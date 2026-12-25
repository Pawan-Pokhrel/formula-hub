import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flagType } from '../src/lib/race/flags.js';

test('a flag is known in both spellings, and an unknown one is left out', () => {
	assert.deepEqual(['RED', 'Yellow', 'SC', 'blue', undefined].map((type) => flagType({ type })), ['Red', 'Yellow', 'SC', null, null]);
	assert.equal(flagType(undefined), null);
});
