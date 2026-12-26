import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearestPages } from '../src/lib/nearest.js';

test('a wrong driver or team address suggests the nearest names', () => {
	assert.equal(nearestPages('/drivers/hamiltn')[0].name, 'Lewis Hamilton');
	assert.equal(nearestPages('/drivers/max-verstapen')[0].href, '/drivers/max-verstappen');
	assert.equal(nearestPages('/teams/ferari')[0].href, '/teams/ferrari');
});

test('nothing is suggested when nothing is near', () => {
	assert.deepEqual(nearestPages('/drivers/zzzzzzzzzz'), []);
	assert.deepEqual(nearestPages('/no-such-page'), []);
	assert.deepEqual(nearestPages('/drivers'), []);
});
