import assert from 'node:assert/strict';
import test from 'node:test';
import { answersOf, gapLines, judge } from '../src/lib/race/yourCalls.js';

const option = (id, pit_lap, compound, p) => ({ id, pit_lap, compound, p_finish_ahead_of_target: p, gap: { low: [-3], mid: [-1], high: [2] } });
const call = {
	lap: 9, team: 'box',
	options: [option('stay', null, null, 0.3), option('box', 10, 'MEDIUM', 0.52), option('wait', 12, 'MEDIUM', 0.4)],
	engineer: option(undefined, 10, 'SOFT', 0.55),
	real: { gap: [[8, 1], [9, 0.9], [10, -4]] },
};

test('the answers are ranked and say who chose them', () => {
	const rows = answersOf(call, 'stay');
	assert.deepEqual(rows.map((row) => row.id), ['engineer', 'box', 'wait', 'stay']);
	assert.deepEqual(rows.map((row) => [row.you, row.team, row.engineer]), [[false, false, true], [false, true, false], [false, false, false], [true, false, false]]);
	const own = answersOf({ ...call, engineer: call.options[1] }, 'box');
	assert.equal(own.length, 3, 'the engineer picked one of the choices');
	assert.ok(own[0].you && own[0].team && own[0].engineer);
});

test('the verdict compares you with the engineer and the team', () => {
	assert.equal(judge(call, 'box', 'Mercedes'), 'You, the engineer and Mercedes agree.');
	assert.equal(judge(call, 'wait', 'Mercedes'), 'Neither the engineer nor Mercedes would do that.');
	assert.equal(judge({ ...call, team: 'stay' }, 'box', 'Mercedes'), 'The engineer is with you. Mercedes was not.');
	assert.equal(judge({ ...call, team: 'stay' }, 'stay', 'Mercedes'), 'You did what Mercedes did. The engineer would not.');
});

test('ahead is above zero, and both lines start at the decision', () => {
	const { real, plan, range } = gapLines(call, call.options[1]);
	assert.deepEqual(real.at(-1), { x: 10, y: 4 });
	assert.deepEqual(plan, [{ x: 9, y: -0.9 }, { x: 10, y: 1 }]);
	assert.deepEqual(range.at(-1), { x: 10, low: -2, high: 3 });
});
