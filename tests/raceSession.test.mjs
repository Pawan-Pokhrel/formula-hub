import assert from 'node:assert/strict';
import test from 'node:test';
import { lapRange, otherSession, raceSession, rate, toSeconds } from '../src/lib/race/session.js';

test('lap times in every spelling the sources use', () => {
	assert.equal(toSeconds('1:26.209'), 86.209);
	assert.equal(toSeconds('0:31.698'), 31.698);
	assert.equal(toSeconds('1:32:03.897'), 5523.897);
	assert.equal(toSeconds('23.8'), 23.8);
	assert.equal(toSeconds(null), null);
	assert.equal(toSeconds('+1 Lap'), null);
});

test('a race without a replay still has its result', () => {
	const session = raceSession({
		year: 1988,
		result: [
			{ position: 1, result: '1', driver_code: null, driver_name: 'Ayrton Senna', team_name: 'McLaren', grid: 1, time: '1:39:12.0', points: 9 },
			{ position: 2, result: 'R', driver_code: null, driver_name: 'Alain Prost', team_name: 'McLaren', grid: 0, status: 'Engine', points: 0 },
		],
	});
	assert.equal(session.hasLaps, false);
	assert.deepEqual(session.people.map((one) => [one.label, one.gap, one.grid]), [['1', '1:39:12.0', 1], ['Out', 'Engine', null]]);
});

test('without the official result the replay says who finished', () => {
	const driver = (code, finish, status) => [code, { code, name: code, surname: code, finish, status }];
	const drivers = Object.fromEntries([driver('HAM', 1, 'Finished'), driver('NOR', 2, '+1 Lap'), driver('VET', 3, 'DSQ'), driver('TSU', 4, 'DNF')]);
	const session = raceSession({ year: 2021, result: null, race: { cars: Object.keys(drivers), drivers, lapsOf: () => [] } });
	assert.deepEqual(session.people.map((one) => [one.label, one.place]), [['1', 1], ['2', 2], ['DSQ', null], ['Out', null]]);
});

test('bests ignore laps we had to estimate', () => {
	const lap = (n, time, estimated = false) => ({ lap: n, time, estimated, compound: 'SOFT', end: n * 90 });
	const race = { cars: ['HAM'], lapsOf: () => [lap(1, 90), lap(2, 70, true), lap(3, 80)], drivers: {} };
	const session = raceSession({ year: 2021, race, sectors: { HAM: [[30, 1, 28], [30, 1, 27], [30, 1, 25]] }, result: [{ position: 1, result: '1', driver_code: 'HAM', driver_name: 'Lewis Hamilton', team_name: 'Mercedes' }] });
	assert.deepEqual(session.own.get('HAM'), { lap: 80, on: 3, sectors: [28, 27, 25] });
	assert.equal(rate(80, session.best.lap, 80), 'best');
	assert.equal(rate(81, 80, 81), 'own');
	assert.equal(rate(null, null, null), '');
});

test('qualifying keeps its three parts', () => {
	const session = otherSession({ session: { name: 'Qualifying' }, rows: [{ position: 1, driver_code: 'HAM', driver_name: 'Lewis Hamilton', team_name: 'Mercedes', q3: '1:26.1' }], laps: {} }, 2021);
	assert.equal(session.kind, 'qualifying');
	assert.deepEqual(session.people[0].parts, [undefined, undefined, '1:26.1']);
});

test('the lap chart keeps to normal laps', () => {
	const rows = [...Array.from({ length: 20 }, (_, i) => ({ time: 80 + i * 0.1 })), { time: 140, inLap: true }, { time: 131 }];
	const [low, high] = lapRange(rows);
	assert.ok(low < 80 && high < 90, `${low} ${high}`);
	assert.equal(lapRange([]), null);
});

test('a sprint shows gaps behind the winner, and a reason for who stopped', () => {
	const row = (position, time, status = 'Finished') => ({ position, driver_code: `D${position}`, driver_name: `D ${position}`, team_name: 'Mercedes', time, status });
	const session = otherSession({ session: { name: 'Sprint' }, rows: [row(1, '25:38.426'), row(2, '0:01.430'), row(3, '1:02.500'), row(4, '+1 Lap'), row(20, 'Vibrations', 'Vibrations')], laps: {} }, 2021);
	assert.deepEqual(session.people.map((one) => [one.label, one.gap]), [['1', '25:38.426'], ['2', '+1.430'], ['3', '+1:02.500'], ['4', '+1 Lap'], ['Out', 'Vibrations']]);
});

test('a guessed practice lap is nobody’s best', () => {
	const lap = (n, time, sectors = ['0:30.0', '0:30.0', '0:40.0'], rest = {}) => ({ lap: n, lap_time_sec: time, sector1: sectors[0], sector2: sectors[1], sector3: sectors[2], ...rest });
	const row = (code, position) => ({ driver_code: code, driver_name: code, team_name: 'Ferrari', position });
	const session = otherSession(
		{
			session: { name: 'Practice 1' },
			rows: [row('BOT', 1), row('VER', 2), row('ALO', 3)],
			laps: { BOT: [lap(1, 100)], VER: [lap(1, 99, [null, '0:30.0', null])], ALO: [lap(1, 98, undefined, { estimated: true })] },
		},
		2022
	);
	assert.equal(session.best.lap, 100);
	assert.deepEqual(['BOT', 'VER', 'ALO'].map((id) => session.own.get(id).lap), [100, null, null]);
});

test('a car many laps down took the flag without a place', () => {
	const line = (code, position, result, laps, status) => ({ position, result, laps, status, driver_code: code, driver_name: code, team_name: 'Ferrari', grid: position });
	const { people } = raceSession({ year: 2026, race: null, result: [line('RUS', 1, '1', 58, 'Finished'), line('STR', 17, 'R', 43, 'Lapped'), line('ALO', 18, 'R', 21, 'Retired')] });
	assert.deepEqual(people.map((one) => [one.label, one.gap]), [['1', 'Finished'], ['NC', '+15 laps'], ['Out', 'Retired']]);
});
