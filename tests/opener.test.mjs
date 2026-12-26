import assert from 'node:assert/strict';
import test from 'node:test';
import { OPENER, daysUntil, openerAfter } from '../src/lib/races/opener.js';

test('days are counted by the calendar, not by the hour', () => {
	assert.equal(daysUntil('2027-03-14', new Date(2027, 2, 13, 23, 59)), 1);
	assert.equal(daysUntil('2027-03-14', new Date(2027, 2, 14, 8)), 0);
	assert.equal(daysUntil('2027-03-14', new Date(2026, 11, 26, 3)), 78);
});

test('the opener is shown only between its season and the one before', () => {
	const winter = Date.parse('2026-12-26');
	assert.equal(openerAfter({ year: 2026 }, winter), OPENER);
	assert.equal(openerAfter({ year: 2027 }, winter), null, 'an old opener is not announced again');
	assert.equal(openerAfter({ year: 2026 }, Date.parse('2027-04-01')), null);
	assert.equal(openerAfter(null, winter), null);
});
