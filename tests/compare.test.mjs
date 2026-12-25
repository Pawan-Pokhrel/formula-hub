import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finishLabel, gridLabel, pickPair, raceGap, winner } from '../src/lib/compare/compare.js';

const KEYS = ['VER', 'NOR', 'HAM'];

test('the leader can be on either side', () => {
	assert.deepEqual(pickPair(KEYS, 'HAM', 'VER'), ['HAM', 'VER']);
	assert.deepEqual(pickPair(KEYS, 'VER', 'HAM'), ['VER', 'HAM']);
});

test('someone missing from the season is replaced, and the other side stays', () => {
	assert.deepEqual(pickPair(KEYS, 'MSC', 'VER'), ['NOR', 'VER']);
	assert.deepEqual(pickPair(KEYS, 'HAM', 'MSC'), ['HAM', 'VER']);
	assert.deepEqual(pickPair(KEYS, '', ''), ['VER', 'NOR']);
	assert.deepEqual(pickPair(KEYS, 'NOR', 'NOR'), ['NOR', 'VER']);
	assert.deepEqual(pickPair([], 'VER', 'NOR'), ['', '']);
});

test('a missing value never wins or loses', () => {
	assert.equal(winner({ lv: null, rv: 4, higherIsBetter: true }), null);
	assert.equal(winner({ lv: 0, rv: 4, higherIsBetter: true }), 'right');
	assert.equal(winner({ lv: 0, rv: 4, higherIsBetter: false }), 'left');
	assert.equal(winner({ lv: 4, rv: 4, higherIsBetter: true }), 'tie');
});

test('a retired car has a number in the results but no place', () => {
	assert.equal(finishLabel({ position: 19, position_text: 'R' }), 'DNF');
	assert.equal(finishLabel({ position: 20, position_text: 'W' }), 'DNS');
	assert.equal(finishLabel({ position: 4, position_text: '4' }), 'P4');
	assert.equal(gridLabel({ grid_position: 0 }), 'Pit lane');
	assert.equal(gridLabel({ grid_position: null }), '-');
});

test('gaps come from the official times', () => {
	const win = { position: 1, time: '1:27:36.635', laps: 58 };
	const second = { position: 2, time: '+1.672', laps: 58 };
	const tenth = { position: 10, time: '+1:12.500', laps: 58 };
	const lapped = { position: 15, time: null, laps: 57 };
	assert.equal(raceGap(win, second), '1.672s');
	assert.equal(raceGap(second, tenth), '1m 10.828s');
	assert.equal(raceGap(tenth, lapped), '1 lap');
	assert.equal(raceGap(lapped, { ...lapped, position: 17 }), '2 places');
});
