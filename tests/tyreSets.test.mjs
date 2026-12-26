import assert from 'node:assert/strict';
import test from 'node:test';
import { tyreSets } from '../src/lib/race/tyreSets.js';

const laps = (...rows) => rows.map(([compound, age, stint], i) => ({ lap: i + 1, compound, age, stint }));

test('a drive through the pit lane is not a new set', () => {
	assert.deepEqual(tyreSets(laps(['MEDIUM', 1, 1], ['MEDIUM', 2, 2], ['MEDIUM', 3, 3], ['HARD', 1, 4])), [
		{ compound: 'MEDIUM', from: 1, to: 3 },
		{ compound: 'HARD', from: 4, to: 4 },
	]);
});

test('the same kind of tyre can be another set', () => {
	assert.deepEqual(tyreSets(laps(['SOFT', 4, 1], ['SOFT', 5, 1], ['SOFT', 1, 2])).map(({ from, to }) => [from, to]), [[1, 2], [3, 3]]);
});

test('without an age the stint decides', () => {
	assert.deepEqual(tyreSets(laps([null, null, 1], [null, null, 1], [null, null, 2])).map(({ from, to }) => [from, to]), [[1, 2], [3, 3]]);
});
