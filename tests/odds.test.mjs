import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	knownOdds,
	knownSelectedOdds,
	lapsWithOdds,
	whyNoOdds,
} from '../src/lib/track/odds.js';

test('no odds before lap 2 is done, or without enough laps left', () => {
	assert.deepEqual(lapsWithOdds(1, 50, 3), []);
	assert.deepEqual(lapsWithOdds(2, 50, 3), [2]);
	assert.deepEqual(lapsWithOdds(20, 50, 3), [20, 19]);
	assert.deepEqual(lapsWithOdds(48, 50, 3), [47]);
	assert.deepEqual(lapsWithOdds(49, 50, 3), []);
	assert.match(whyNoOdds(0, 50, 3), /start once lap 2/);
	assert.match(whyNoOdds(49, 50, 3), /Fewer than 3/);
	assert.equal(whyNoOdds(20, 50, 3), null);
});

const pair = (p, known) => ({
	attacker_driver: 'HAM',
	target_driver: 'VER',
	p_overtake: p,
	known_at_sec: known,
});
const answers = [
	{ lap: 20, adjacent_pairs: [pair(0.4, 1010)], selected_pair: pair(0.4, 1010) },
	{ lap: 19, adjacent_pairs: [pair(0.2, 920)], selected_pair: pair(0.2, 920) },
];

test('a pair keeps its last odds until both cars have finished the new lap', () => {
	for (const read of [(t) => knownOdds(answers, t).get('HAM>VER'), (t) => knownSelectedOdds(answers, t)]) {
		assert.deepEqual([read(1009).lap, read(1009).p_overtake], [19, 0.2]);
		assert.deepEqual([read(1010).lap, read(1010).p_overtake], [20, 0.4]);
		assert.ok(!read(900));
	}
});

test('older odds go once the new lap has none for that pair', () => {
	const pitting = { attacker_driver: 'HAM', target_driver: 'VER', known_at_sec: 1010 };
	const newest = {
		lap: 20,
		adjacent_pairs: [],
		adjacent_without_odds: [pitting],
		selected_pair: null,
		selected_pair_known_at_sec: 1010,
	};
	const both = [newest, answers[1]];
	assert.equal(knownOdds(both, 1009).get('HAM>VER').lap, 19);
	assert.equal(knownOdds(both, 1010).size, 0);
	assert.equal(knownSelectedOdds(both, 1009).lap, 19);
	assert.equal(knownSelectedOdds(both, 1010), null);
});
