import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carLap, currentLap, lapStartSecond, lastCompletedLap } from '../src/lib/track/laps.js';

const starts = [0, 100.2, 190, 280];

test('the counter shows the lap being driven', () => {
	const at = [0, 100, 101, 189, 190, 279, 280, 999];
	assert.deepEqual(at.map((t) => currentLap(starts, t)), [1, 1, 2, 2, 3, 3, 3, 3]);
	assert.deepEqual(at.map((t) => lastCompletedLap(starts, t)), [0, 0, 1, 1, 2, 2, 3, 3]);
	assert.equal(currentLap(undefined, 5), 0);
	assert.equal(lastCompletedLap(undefined, 5), 0);
});

test('jumping to a lap lands on that lap', () => {
	for (const lap of [1, 2, 3]) assert.equal(currentLap(starts, lapStartSecond(starts, lap)), lap);
});

test('a lapped car is on its own lap', () => {
	assert.equal(carLap({ progressLaps: 1.4 }, 3), 2);
	assert.equal(carLap({ progressLaps: 3 }, 3), 3);
	assert.equal(carLap({}, 3), 3);
});
