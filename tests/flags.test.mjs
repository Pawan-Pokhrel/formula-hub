import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flagPlace, flagType, flagsOnLap } from '../src/lib/track/flags.js';

const types = (flags, lap) => flagsOnLap(flags, lap).map(flagType);

test('a flag shows on every lap until it ends', () => {
	const flags = [{ type: 'SC', lap: 2, end_lap: 4 }];
	assert.deepEqual([1, 2, 3, 4, 5].map((lap) => types(flags, lap).length), [0, 1, 1, 1, 0]);
});

test('yellow stays yellow, and the most serious flag comes first', () => {
	const flags = [
		{ type: 'Yellow', lap: 3, end_lap: 3, sector: 7 },
		{ type: 'DoubleYellow', lap: 3, end_lap: 3 },
		{ type: 'RED', lap: 3, end_lap: 3 },
	];
	assert.deepEqual(types(flags, 3), ['Red', 'DoubleYellow', 'Yellow']);
	assert.equal(flagPlace(flags[0]), 'Sector 7');
	assert.equal(flagPlace(flags[1]), '');
});

test('races stored without an end lap still show their first lap', () => {
	assert.deepEqual(types([{ type: 'SC', lap: 5 }], 5), ['SC']);
	assert.deepEqual(types([{ type: 'SC', lap: 5 }], 6), []);
	assert.deepEqual(flagsOnLap(undefined, 1), []);
});
