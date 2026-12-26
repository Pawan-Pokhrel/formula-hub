import assert from 'node:assert/strict';
import test from 'node:test';
import { firstBand, splitByWinner, verdict } from '../src/lib/marks.js';

test('a difference that can be luck is not called a fault', () => {
	assert.match(verdict({ said: 0.649, happened: 0.692, count: 143 }), /good as its word/);
	assert.match(verdict({ said: 0.965, happened: 0.929, count: 1311 }), /Too sure: it happened 4 points less/);
	assert.match(verdict({ said: 0.549, happened: 0.628, count: 296 }), /Too careful/);
	assert.match(verdict({ said: 0.942, happened: 0.929, count: 14 }), /Only 14 cases/);
});

test('it opens on 60 to 70%, or on the first band without one', () => {
	assert.equal(firstBand([{ from: 0.5 }, { from: 0.6 }]), 1);
	assert.equal(firstBand([{ from: 0.5 }]), 0);
});

test('laps are split by who was closer, and a tie is no win', () => {
	const { good, bad } = splitByWinner([{ mae: 1, last_lap: 2 }, { mae: 2, last_lap: 2 }, { mae: 3, last_lap: 2 }]);
	assert.deepEqual([good.length, bad.length], [1, 2]);
});
