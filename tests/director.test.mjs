import assert from 'node:assert/strict';
import test from 'node:test';
import { createClock } from '../src/lib/race/clock.js';
import { TARGET_SEC, carsIn, directRace, happened } from '../src/lib/race/director.js';

const moment = (t, kind, m, more = {}) => ({ t, kind, m, lap: 1, ...more });
const race = {
	end: 5600,
	flags: [{ type: 'Red', from: 1000, to: 1900 }],
	moments: [
		moment(0, 'start', 10), moment(600, 'out', 6, { car: 'TSU' }), moment(2090, 'lead', 6, { car: 'HAM' }),
		moment(4424, 'pass', 7, { car: 'HAM', other: 'LEC' }), moment(4436, 'pass', 4, { car: 'RIC', other: 'PER' }),
		moment(5026, 'pass', 10, { car: 'HAM', other: 'VER' }), moment(5587, 'finish', 10, { car: 'HAM' }),
	],
};

test('a race takes about four minutes, with real speed in every moment', () => {
	const film = directRace(race);
	assert.ok(Math.abs(film.length - TARGET_SEC) < 3, `took ${film.length}`);
	assert.equal(film.shots.length, 6, 'the two passes at 4424 and 4436 are one shot');
	for (const event of race.moments) assert.equal(film.rate(Math.min(event.t, race.end - 1)), 1);
	assert.ok(film.rate(3000) > 10);
	assert.ok(film.rate(1500) > film.rate(3000), 'a stopped race goes by faster');
});

test('a race full of moments keeps the strongest ones', () => {
	const many = { ...race, moments: Array.from({ length: 40 }, (_, i) => moment(100 + i * 130, 'pass', i % 10, { car: 'HAM', other: 'VER' })) };
	const { shots, length } = directRace(many);
	assert.ok(shots.length < 20 && shots.every((shot) => shot.events[0].m >= 6));
	assert.ok(length < TARGET_SEC + 5);
});

test('the caption never tells what is still to come', () => {
	const film = directRace(race);
	const shot = film.shots[film.shotAt(5020).index];
	assert.equal(happened(shot, 5025), null);
	assert.equal(happened(shot, 5026).kind, 'pass');
	assert.deepEqual(carsIn(shot, 5020), ['HAM', 'VER']);
	assert.deepEqual(film.shotAt(3000), { index: 3, on: false, over: false });
});

test('next and before go to the moment you would expect', () => {
	const film = directRace(race);
	const at = (second, way) => film.shots.indexOf(film.step(second, way));
	assert.deepEqual([at(5, 1), at(5, -1)], [1, 0]);
	assert.deepEqual([at(3000, 1), at(3000, -1)], [3, 2], 'between two shots the one ahead is next');
	assert.deepEqual([at(5599, 1), at(5599, -1)], [5, 5], 'after the last one there is only the way back');
});

test('the clock follows the Director until somebody picks a speed', () => {
	let at = 0;
	let step;
	const clock = createClock({ end: 1000, now: () => at, frame: (run) => ((step = run), 1), cancel: () => {} });
	const second = () => ((at += 100), step());
	clock.setSpeed(2);
	clock.direct((time) => (time < 10 ? 50 : 1));
	clock.play();
	for (let i = 0; i < 4; i++) second();
	assert.ok(clock.time > 10 && clock.time < 16, `at ${clock.time}`);
	assert.equal(clock.state.speed, 1);
	clock.direct(null);
	assert.deepEqual([clock.state.directed, clock.state.speed], [false, 2]);
	clock.direct(() => 30);
	clock.faster();
	assert.deepEqual([clock.state.directed, clock.state.speed], [false, 5]);
});
