import assert from 'node:assert/strict';
import test from 'node:test';
import { doubt, isNormal, neutralLaps, nextLap, scoreSoFar } from '../src/lib/race/forecast.js';

/** Eight laps of 90 s, with a stop at the end of lap 5 and a safety car on lap 7. */
const times = [95, 90, 90.4, 90.2, 100, 105, 120, 91];
const laps = times.map((time, i) => ({ lap: i + 1, time, end: times.slice(0, i + 1).reduce((a, b) => a + b), inLap: i === 4, outLap: i === 5 }));
const starts = [0, ...laps.map((lap) => lap.end)];
const race = {
	totalLaps: 8,
	retired: new Map(),
	finished: new Map(),
	flags: [{ type: 'SC', from: starts[6] + 5, to: starts[7] - 5 }, { type: 'Yellow', from: 0, to: 50 }],
	lapAt: (second) => Math.max(1, starts.findLastIndex((start) => start <= second) + 1),
	lapsOf: () => laps,
	fastest: () => ({ time: 90 }),
	flagsAt: (second) => race.flags.filter((flag) => second >= flag.from && second < flag.to),
};
const forecast = { laps: { HAM: { 3: 90.1, 4: 90.4, 5: 90.3, 6: 95, 7: 91, 8: 70 } } };

test('only a normal lap after a normal lap counts', () => {
	const neutral = neutralLaps(race);
	assert.deepEqual([...neutral], [7]);
	assert.deepEqual(laps.map((lap) => isNormal(laps, lap.lap, neutral)), [false, false, true, true, false, false, false, false]);
});

test('the score stops at the present and compares with the last lap', () => {
	const score = scoreSoFar(race, 'HAM', forecast, starts[4] + 1, neutralLaps(race));
	assert.equal(score.laps, 2);
	assert.ok(Math.abs(score.model - (0.3 + 0.2) / 2) < 1e-9 && Math.abs(score.simple - (0.4 + 0.2) / 2) < 1e-9);
	assert.equal(score.list.at(-1).lap, 4);
});

test('the next lap follows the last finished one', () => {
	const next = nextLap(race, 'HAM', forecast, starts[3] + 10);
	assert.deepEqual([next.lap, next.guess, next.last.lap, next.recent.length], [4, 90.4, 3, 3]);
	assert.equal(nextLap(race, 'HAM', forecast, 10).guess, null);
	assert.equal(nextLap(race, 'HAM', forecast, starts[8] + 1).over, true);
});

test('nothing is forecast for a car that is out or home a lap down', () => {
	const home = nextLap({ ...race, finished: new Map([['HAM', starts[4]]]) }, 'HAM', forecast, starts[4] + 1);
	assert.deepEqual([home.over, home.out, home.guess, home.last.lap], [true, false, null, 4]);
	const out = nextLap({ ...race, retired: new Map([['HAM', starts[4] + 20]]) }, 'HAM', forecast, starts[4] + 30);
	assert.deepEqual([out.over, out.out, out.guess], [true, true, null]);
	assert.equal(nextLap(race, 'HAM', forecast, starts[8] + 1).lap, 8, 'never a lap the race does not have');
});

test('a lap nobody could drive is not shown', () => {
	const next = nextLap(race, 'HAM', forecast, starts[7] + 1);
	assert.deepEqual([next.guess, next.odd], [null, true]);
});

test('it says when to doubt the forecast', () => {
	assert.match(doubt(race, {}, starts[6] + 10), /safety car/);
	assert.match(doubt(race, { last: { outLap: true } }, starts[5] + 1), /pits/);
	assert.equal(doubt(race, { last: {} }, starts[3] + 1), null);
});
