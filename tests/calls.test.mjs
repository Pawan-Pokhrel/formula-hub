import assert from 'node:assert/strict';
import test from 'node:test';
import { callWords, compareWords, opinions, percent, pitWindow, rejoinAt } from '../src/lib/race/calls.js';

const name = (id) => ({ HAM: 'Hamilton', VER: 'Verstappen' })[id];
const plan = (pit_lap, compound, share, more) => ({ plan: `${pit_lap}${compound}`, pit_lap, compound, expected_position: 2 - share, p_finish_ahead_of_target: share, position_distribution: { 1: share, 2: 1 - share }, p_catch: 0, median_catch_lap: null, ...more });
const answer = (plans, more = {}) => ({
	driver: 'HAM', target: 'VER', decision_lap: 41, total_laps: 66, can_call: true, best: plans[0], plans, neutral: null, rivals_do_the_opposite: [],
	model: { pit_loss_s: 24.1, gap_to_target_s: 0.9, driver_tyres: { compound: 'MEDIUM', age: 13 }, deg_s_per_lap: { SOFT: 0.05, MEDIUM: 0.06 }, compound_offset_s: { SOFT: 0, MEDIUM: 0 } },
	...more,
});

test('the call says when, on what, and how likely it is to work', () => {
	const words = callWords(answer([plan(44, 'SOFT', 0.74, { p_catch: 0.8, median_catch_lap: 62 }), plan(null, null, 0)]), name);
	assert.equal(words.title, 'Box lap 44 for softs');
	assert.deepEqual(words.odds, { share: 0.74, text: 'to finish ahead of Verstappen' });
	assert.match(words.reasons.join(' '), /24 seconds.*1\.0 seconds a lap faster.*lap 62, in 80%/);
	assert.equal(callWords(answer([plan(42, 'SOFT', 0.7)]), name).title, 'Box this lap for softs');
});

test('a close call is named, and leading means staying ahead', () => {
	const leading = answer([plan(null, null, 0.55), plan(45, 'SOFT', 0.5)]);
	leading.model.gap_to_target_s = -2;
	const words = callWords(leading, name);
	assert.equal(words.title, 'Stay out to the flag');
	assert.match(words.odds.text, /^to stay ahead/);
	assert.match(words.reasons.join(' '), /It is close: box lap 45 for softs gives 50%/);
});

test('when the engineer can’t help it says why', () => {
	const words = callWords({ can_call: false, message: 'Rain is reported.' }, name);
	assert.deepEqual([words.title, words.odds, words.reasons], ['I can’t call this', null, ['Rain is reported.']]);
});

test('the pit window holds the laps that are about as good', () => {
	assert.deepEqual(pitWindow(answer([plan(44, 'SOFT', 0.74), plan(46, 'SOFT', 0.71), plan(42, 'SOFT', 0.7), plan(50, 'SOFT', 0.4), plan(45, 'HARD', 0.73)])), { from: 42, to: 46, compound: 'SOFT' });
	assert.equal(pitWindow(answer([plan(null, null, 1)])), null);
});

test('second opinions are compared in words', () => {
	const list = opinions({ answer: answer([plan(44, 'SOFT', 0.74)]), rules: { recommendations: [{ stops_remaining: 1, pit_lap: 41, compound: 'SOFT' }] }, model: { laps_to_pit: 17.2, recommended_compound: 'MEDIUM', confidence: 0.92 }, lap: 41, totalLaps: 66 });
	assert.deepEqual(list.map((one) => [one.id, one.stop, one.tyre]), [['engineer', 44, 'SOFT'], ['rules', 42, 'SOFT'], ['model', 58, 'MEDIUM']]);
	assert.equal(compareWords(list), 'They disagree on when, from lap 42 to lap 58, and on the tyre.');
	assert.equal(compareWords(list.slice(0, 2)), 'Both agree: softs, around lap 42.');
	assert.equal(compareWords([{ ...list[0], name: 'The engineer' }, { ...list[1], stop: null }]), 'They disagree: the engineer would stop again, rules of thumb would not.');
});

test('where a stop would put the car', () => {
	const board = [['VER', 0], ['HAM', 0.9], ['BOT', 9], ['LEC', 28]].map(([id, gapLeader], i) => ({ id, gapLeader, position: i + 1, active: true }));
	assert.deepEqual(rejoinAt(board, 'HAM', 24).place, 3);
	assert.equal(rejoinAt(board, 'HAM', 24).behind, 'BOT');
	assert.equal(rejoinAt([{ ...board[0] }, { ...board[3], position: 2 }], 'VER', 20).place, 1);
});

test('small and large shares keep their meaning', () => {
	assert.deepEqual([0, 0.004, 0.5, 0.997, 1].map(percent), ['0%', 'under 1%', '50%', 'over 99%', '100%']);
});
