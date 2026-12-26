import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carLap, currentLap } from '../src/lib/race/lapCount.js';

const starts = [0, 100.2, 190, 280];

test('the counter shows the lap being driven', () => {
	const at = [0, 100, 101, 189, 190, 279, 280, 999];
	assert.deepEqual(at.map((t) => currentLap(starts, t)), [1, 1, 2, 2, 3, 3, 3, 3]);
	assert.equal(currentLap(undefined, 5), 0);
});

test('a lapped car is on its own lap', () => {
	assert.equal(carLap({ progressLaps: 1.4 }, 3), 2);
	assert.equal(carLap({ progressLaps: 3 }, 3), 3);
	assert.equal(carLap({}, 3), 3);
});
