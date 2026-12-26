import assert from 'node:assert/strict';
import test from 'node:test';
import { createClock } from '../src/lib/race/clock.js';
import { decodePart, emptyColumns, partOf } from '../src/lib/race/decode.js';
import { clockTime, lapTime, ordinal, surnameOf } from '../src/lib/race/names.js';
import { createRace, placeAt } from '../src/lib/race/race.js';
import { loadRace } from '../src/lib/race/load.js';
import { describe, goingOn, inFeed } from '../src/lib/race/words.js';

const COLUMNS = [['x', 10000, 2], ['y', 10000, 2], ['pos', 1, 1], ['gapLeader', 1000, 3], ['gapAhead', 1000, 3], ['laps', 10000, 3]];

/** The packing in app/services/replay_pack.py, for small examples. */
function pack(rows) {
	const planes = COLUMNS.flatMap(([name, , width]) => {
		const folded = rows[name].flatMap((row) => row.map((value, i) => value - (i ? row[i - 1] : 0)).map((d) => (d >= 0 ? d * 2 : -d * 2 - 1)));
		return Array.from({ length: width }, (_, byte) => folded.map((value) => (value >> (8 * byte)) & 255)).flat();
	});
	return new Uint8Array(planes).buffer;
}

const row = (car) => ({ time: [90, 80], end: [90, car === 'VER' ? 172 : 170], pos: [1, 1], tyre: 'S?', age: [1, null], stint: [1, 1], marks: '05' });
const header = {
	format: 1, seconds: 200, parts: [0, 100], columns: COLUMNS, cars: ['HAM', 'VER', 'TSU'], version: 'a',
	info: { year: 2021, round: 4, event: 'Test Grand Prix', total_laps: 2, duration_sec: 199, position_source: 'timing' },
	track: { x: [0, 1], y: [0, 1], sectors: [] },
	drivers: {
		HAM: { full_name: 'Lewis Hamilton', number: 44, team: 'Mercedes', grid_position: 1, finish_position: 1, status: 'Finished', laps_completed: 2 },
		VER: { full_name: 'Max Verstappen', number: 33, team: 'Red Bull', grid_position: 2, finish_position: 2, status: 'Finished', laps_completed: 2 },
		TSU: { full_name: 'Yuki Tsunoda', number: 22, team: 'AlphaTauri', grid_position: 3, finish_position: 3, status: 'DNF', retired_at_sec: 120, laps_completed: 1 },
	},
	lapStarts: [0, 90, 170], laps: { HAM: row('HAM'), VER: row('VER') },
	stops: [{ abbr: 'VER', lap: 1, time_sec: 80, duration_sec: 22 }],
	flags: [{ type: 'Yellow', start_sec: 100, end_sec: 130 }, { type: 'SC', start_sec: 110, end_sec: null }],
	drs: null, weather: [[0, 20, 30, 50, 1, 0], [100, 21, 31, 50, 1, 1]],
	events: [{ t: 95, lap: 2, kind: 'pass', car: 'VER', other: 'HAM', pos: 1, m: 9 }, { t: 170, lap: 2, kind: 'finish', car: 'HAM', m: 10 }, { t: 172, lap: 2, kind: 'finish', car: 'VER' }],
	incidents: [], odds: { horizon: 3, laps: { 1: { 'VER>HAM': 40.5 }, 2: { 'VER>HAM': null } } },
};
const flat = (length, values) => values.map((value) => Array.from({ length }, (_, i) => (typeof value === 'function' ? value(i) : value)));
const part = (from, length) =>
	pack({
		x: flat(length, [(i) => (from + i) * 10, (i) => (from + i) * 9, -1]), y: flat(length, [100, 5000, -1]),
		pos: flat(length, [(i) => (from + i >= 95 && from + i < 120 ? 2 : 1), (i) => (from + i >= 95 && from + i < 120 ? 1 : 2), 3]),
		gapLeader: flat(length, [0, 1250, -1]), gapAhead: flat(length, [-1, 1250, 70_000]), laps: flat(length, [(i) => (from + i) * 100, (i) => (from + i) * 99, -1]),
	});

function ready() {
	const race = createRace(structuredClone(header));
	race.add(0, part(0, 100));
	race.add(1, part(100, 100));
	return race;
}

test('a part decodes to the numbers that went in, and says when it is cut short', () => {
	const columns = emptyColumns(header);
	decodePart(header, 1, part(100, 100), columns);
	assert.equal(columns.x[100], 1000);
	assert.equal(columns.x[199], 1990);
	assert.equal(columns.x[0], -1);
	assert.equal(columns.gapAhead[2 * 200 + 150], 70_000);
	assert.throws(() => decodePart(header, 1, new ArrayBuffer(12), columns), /12 bytes/);
	assert.equal(partOf(header, 99), 0);
	assert.equal(partOf(header, 100), 1);
});

test('the order is unknown until its part has arrived', () => {
	const race = createRace(structuredClone(header));
	assert.equal(race.board(10), null);
	race.add(0, part(0, 100));
	assert.deepEqual(race.board(10).map((r) => r.id), ['HAM', 'VER', 'TSU']);
	assert.equal(race.board(150), null);
});

test('the board follows passes, retirements and the flag', () => {
	const race = ready();
	assert.deepEqual(race.board(0).map((r) => r.gapAhead), [null, null, null]);
	const passed = race.board(100);
	assert.deepEqual(passed.map((r) => [r.id, r.position, r.gained]), [['VER', 1, 1], ['HAM', 2, -1], ['TSU', 3, 0]]);
	assert.equal(race.board(121).find((r) => r.id === 'TSU').status, 'DNF');
	assert.equal(race.board(120).find((r) => r.id === 'TSU').active, true);
	assert.equal(race.board(170).find((r) => r.id === 'HAM').finished, true);
	assert.equal(race.board(171).find((r) => r.id === 'VER').finished, false);
	assert.equal(race.end, 180);
});

test('the end takes in the last car, half a second late or stopped on the line', () => {
	const late = structuredClone(header);
	late.info.duration_sec = 172.6;
	late.laps.VER.end = [90, 172.6];
	late.events[2].t = 172.6;
	let race = createRace(late);
	assert.equal(race.end, 173);
	assert.equal(race.eventsBy(race.end), 3, 'the last car to finish is in the feed');

	late.info.duration_sec = 199;
	late.drivers.TSU.retired_at_sec = 188.5;
	late.events.push({ t: 188.5, lap: 2, kind: 'out', car: 'TSU' }, { t: 195, lap: 2, kind: 'flag', flag: 'Red', m: 9 });
	race = createRace(late);
	race.add(1, part(100, 100));
	assert.equal(race.end, 189);
	assert.equal(race.board(race.end).find((r) => r.id === 'TSU').active, false);
	assert.deepEqual(race.events.map((event) => event.kind), ['pass', 'finish', 'finish', 'out'], 'a flag after everyone is home is left out');
	assert.equal(race.moments.length, 2);
});

test('a part that fails is asked for again', async (t) => {
	const asked = [];
	t.mock.timers.enable({ apis: ['setTimeout'] });
	t.mock.method(globalThis, 'fetch', async (url) => {
		asked.push(url.split('/').at(-1));
		if (url.endsWith('replay.json')) return new Response(JSON.stringify(header));
		if (url.endsWith('1.bin') && asked.length < 4) throw new TypeError('offline');
		return new Response(url.endsWith('0.bin') ? part(0, 100) : part(100, 100));
	});
	const { race, rest } = await loadRace(2021, 4, {});
	await new Promise(setImmediate);
	assert.equal(race.isLoaded(150), false);
	t.mock.timers.tick(1000);
	await rest;
	assert.deepEqual(asked, ['replay.json', '0.bin', '1.bin', '1.bin']);
	assert.equal(race.isLoaded(150), true);
});

test('tyres, pits, flags and weather at a moment', () => {
	const race = ready();
	assert.deepEqual(race.tyreOn('HAM', 2), { compound: 'SOFT', age: 2 });
	assert.equal(race.tyreOn('TSU', 1), null);
	assert.equal(race.inPit('VER', 90), true);
	assert.equal(race.inPit('VER', 103), false);
	assert.deepEqual(race.flagsAt(115).map((f) => f.type), ['SC', 'Yellow']);
	assert.equal(race.weatherAt(99).rain, false);
	assert.equal(race.weatherAt(100).rain, true);
	assert.equal(race.lapsOf('HAM')[1].estimated, true);
	assert.equal(race.lapsOf('HAM')[1].inLap, true);
	// An estimated lap is never the fastest.
	assert.equal(race.fastest(175).time, 90);
});

test('odds show only once both cars have finished the lap they belong to', () => {
	const race = ready();
	assert.equal(race.odds('VER', 'HAM', 89), null);
	assert.deepEqual(race.odds('VER', 'HAM', 90), { chance: 40.5, lap: 1 });
	assert.equal(race.odds('VER', 'HAM', 173), null);
	assert.equal(race.odds('HAM', 'VER', 90), null);
});

test('a car moves smoothly between seconds and is nowhere without data', () => {
	const race = ready();
	const at = {};
	assert.equal(placeAt(race, 'HAM', 10.5, at), true);
	assert.ok(Math.abs(at.x - 0.0105) < 1e-9);
	assert.equal(placeAt(race, 'TSU', 10, at), false);
	assert.equal(placeAt(race, 'HAM', 199, at), true);
});

test('events in words', () => {
	const race = ready();
	assert.equal(describe(race.events[0], race).title, 'Verstappen takes the lead');
	assert.equal(describe(race.events[1], race).title, 'Hamilton wins');
	assert.equal(describe(race.events[2], race).detail, '2nd at the line');
	assert.equal(inFeed({ kind: 'pass', pos: 15 }, 'all'), false);
	const stop = { kind: 'pit', t: 80, sec: 22 };
	assert.deepEqual([goingOn(stop, 80), goingOn(stop, 102), goingOn({ kind: 'pit', t: 80 }, 81)], [true, false, false]);
	assert.equal(inFeed({ kind: 'pass', pos: 15 }, 'pass'), true);
});

test('names and times', () => {
	assert.equal(surnameOf('Nyck de Vries'), 'de Vries');
	assert.equal(lapTime(78.149), '1:18.149');
	assert.equal(lapTime(59.9996), '1:00.000');
	assert.equal(lapTime(null), '–');
	assert.equal(clockTime(5026), '1:23:46');
	assert.deepEqual([1, 2, 3, 11, 22].map(ordinal), ['1st', '2nd', '3rd', '11th', '22nd']);
});

function fakeClock(options = {}) {
	let now = 0;
	let queued = null;
	const clock = createClock({
		end: 100, now: () => now, cancel: () => (queued = null),
		frame: (step) => {
			queued = step;
			return 1;
		},
		...options,
	});
	const run = (ms, every = 20) => {
		for (const until = now + ms; now < until; ) {
			now += every;
			const step = queued;
			queued = null;
			step?.();
		}
	};
	return { clock, run, idle: () => queued === null };
}

test('the clock runs, stops at the end and asks for no frames while paused', () => {
	const { clock, run, idle } = fakeClock();
	assert.equal(idle(), true);
	clock.play();
	run(2000);
	assert.ok(Math.abs(clock.time - 2) < 0.05);
	clock.pause();
	assert.equal(idle(), true);
	clock.setSpeed(50);
	clock.play();
	run(3000);
	assert.equal(clock.time, 100);
	assert.equal(clock.state.playing, false);
	assert.equal(idle(), true);
});

test('listeners hear at most ten times a second, painters every frame', () => {
	const { clock, run } = fakeClock();
	let told = 0;
	let painted = 0;
	clock.setSpeed(50);
	clock.subscribe(() => told++);
	clock.onPaint(() => painted++);
	clock.play();
	run(1000);
	assert.ok(told <= 12, `${told}`);
	assert.equal(painted, 50);
});

test('the clock waits for a part that has not arrived, then goes on', () => {
	let have = 10;
	const { clock, run } = fakeClock({ isLoaded: (second) => second < have });
	clock.seek(8);
	clock.play();
	run(3000);
	assert.equal(clock.state.waiting, true);
	assert.ok(clock.time < 10);
	have = 100;
	run(1000);
	assert.equal(clock.state.waiting, false);
	assert.ok(clock.time > 9.5);
});

test('a clock that stands still hears that its part has arrived', () => {
	let have = 10;
	const { clock } = fakeClock({ isLoaded: (second) => second < have });
	let painted = 0;
	clock.seek(50);
	clock.onPaint(() => painted++);
	assert.equal(clock.state.waiting, true);
	have = 100;
	clock.arrived();
	assert.equal(clock.state.waiting, false);
	assert.equal(painted, 1);
});

test('play until a moment stops there', () => {
	const { clock, run } = fakeClock();
	clock.play({ until: 3 });
	run(5000);
	assert.equal(clock.time, 3);
	assert.equal(clock.state.playing, false);
});

test('a pair far behind the leader still has odds from the last lap both finished', () => {
	const late = structuredClone(header);
	late.info.total_laps = 4;
	late.lapStarts = [0, 40, 80, 120, 160];
	for (const car of ['HAM', 'VER']) late.laps[car] = { ...late.laps[car], time: [70, 70], end: [70, 170] };
	late.odds.laps = { 1: { 'VER>HAM': 22 } };
	const race = createRace(late);
	assert.deepEqual(race.odds('VER', 'HAM', 130), { chance: 22, lap: 1 });
	assert.equal(race.odds('VER', 'HAM', 60), null);
});

test('after a red flag the order stands until the cars race again, not only until the line', () => {
	const stopped = structuredClone(header);
	stopped.flags = [{ type: 'Red', start_sec: 30, end_sec: 70, racing_sec: 95 }];
	const race = createRace(stopped);
	const places = (from, length) =>
		pack({
			x: flat(length, [0, 0, 0]), y: flat(length, [0, 0, 0]),
			pos: flat(length, [(i) => (from + i < 40 ? 1 : 2), (i) => (from + i < 40 ? 2 : 1), 3]),
			gapLeader: flat(length, [0, 0, 0]), gapAhead: flat(length, [0, 0, 0]), laps: flat(length, [0, 0, 0]),
		});
	race.add(0, places(0, 100));
	assert.deepEqual([20, 50, 92, 97].map((second) => race.board(second)[0].id), ['HAM', 'HAM', 'HAM', 'VER']);
});

test('the first tyre of a stop is left out when nobody knows it', () => {
	const race = createRace(structuredClone(header));
	const stop = { kind: 'pit', car: 'VER', t: 10, sec: 20.3, to: 'HARD' };
	assert.equal(describe({ ...stop, from: 'UNKNOWN' }, race).detail, 'Hards, 20.3 s in the pit lane');
	assert.equal(describe({ ...stop, from: 'SOFT' }, race).detail, 'Softs to hards, 20.3 s in the pit lane');
});

test('a race that was packed again is loaded anew, and a missing part is not asked for for ever', async (t) => {
	const real = globalThis.fetch;
	t.after(() => (globalThis.fetch = real));
	const asked = [];
	globalThis.fetch = async (url, { cache } = {}) => {
		asked.push([url.split('/').at(-1), cache]);
		return url.endsWith('replay.json') ? new Response(JSON.stringify(header)) : new Response('', { status: 404 });
	};
	await assert.rejects(loadRace(2021, 4, {}), { status: 404 });
	assert.deepEqual(asked.filter(([name]) => name === 'replay.json').map(([, cache]) => cache), [undefined, 'reload']);
});
