import assert from 'node:assert/strict';
import { test } from 'node:test';
import { whyNoOdds } from '../src/lib/race/fights.js';

test('no odds before lap 2 is done, or without enough laps left', () => {
	assert.match(whyNoOdds(1, 50, 3), /start once lap 2/);
	assert.match(whyNoOdds(49, 50, 3), /Fewer than 3/);
	assert.equal(whyNoOdds(48, 50, 3), null);
	assert.equal(whyNoOdds(20, 50, 3), null);
});
