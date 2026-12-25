import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placesGained, recentForm, share, withRounds } from '../src/lib/seasonForm.js';

const rounds = [
	{ round: 1, finish_text: '6', place: 6 },
	{ round: 2, finish_text: 'R', place: 8 },
	{ round: 3, finish_text: null, place: 8 },
	{ round: 4, finish_text: '1', place: 3 },
];

test('recent form is the real results, and skips races the driver was not in', () => {
	assert.equal(recentForm(rounds), 'P6 Ret P1');
	assert.equal(recentForm(rounds, 2), 'Ret P1');
	assert.equal(recentForm([]), null);
});

test('the trend compares championship places, and is unknown without them', () => {
	assert.deepEqual(placesGained(rounds, 2), { places: 5, since: 2 });
	assert.deepEqual(placesGained(rounds, 20), { places: 3, since: 1 });
	assert.equal(placesGained(rounds.slice(0, 1)), null);
	assert.equal(placesGained(rounds.map((item) => ({ ...item, place: null }))), null);
});

test('a bar is as long as its value', () => {
	assert.equal(share(0, 400), 0);
	assert.equal(share(100, 400), 25);
	assert.equal(share(5, 0), 0);
});

test('drivers without rounds keep an empty list', () => {
	const drivers = withRounds([{ driver_code: 'AAA' }, { driver_code: 'BBB' }], [{ driver_code: 'AAA', rounds }]);
	assert.equal(drivers[0].rounds, rounds);
	assert.deepEqual(drivers[1].rounds, []);
});
