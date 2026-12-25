import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attackAid } from '../src/lib/track/battles.js';

const wetRace = { season: 2021, drsPeriods: [[2953, 3088], [5354, 7424]], lap: 30, interval: 0.6 };

test('DRS shows only while race control allowed it', () => {
	assert.equal(attackAid({ ...wetRace, timeSec: 2952 }), null);
	assert.equal(attackAid({ ...wetRace, timeSec: 2953 }).label, 'DRS');
	assert.equal(attackAid({ ...wetRace, timeSec: 3088 }), null);
	assert.equal(attackAid({ ...wetRace, timeSec: 6000 }).label, 'DRS');
	assert.equal(attackAid({ ...wetRace, drsPeriods: [], timeSec: 6000 }), null);
});

test('a car that is too far back, or behind the safety car, gets no badge', () => {
	assert.equal(attackAid({ ...wetRace, timeSec: 6000, interval: 1.01 }), null);
	assert.equal(attackAid({ ...wetRace, timeSec: 6000, interval: undefined }), null);
	assert.equal(attackAid({ ...wetRace, timeSec: 6000, neutralised: true }), null);
	assert.equal(attackAid({ ...wetRace, timeSec: 6000, lap: 1 }), null);
});

test('2026 never says DRS, and an older race without DRS times only says in range', () => {
	for (const drsPeriods of [null, undefined, [[0, 9000]]]) {
		const aid = attackAid({ ...wetRace, season: 2026, drsPeriods, timeSec: 6000 });
		assert.equal(aid.label, 'In range');
		assert.match(aid.title, /Overtake Mode/);
	}
	const unknown = attackAid({ ...wetRace, drsPeriods: null, timeSec: 6000 });
	assert.equal(unknown.label, 'In range');
	assert.doesNotMatch(unknown.title, /Overtake Mode/);
});
