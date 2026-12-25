import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultSession, isAnswerFor, listEvents } from '../src/lib/telemetry.js';

const answer = { event: { year: 2024, round: 5 }, session: { name: 'Qualifying' } };

test('an answer counts only for the race and session that were asked for', () => {
	assert.equal(isAnswerFor(answer, { year: 2024, round: 5, session: 'qualifying' }), true);
	assert.equal(isAnswerFor(answer, { year: 2025, round: 5, session: 'Qualifying' }), false);
	assert.equal(isAnswerFor(answer, { year: 2024, round: 6, session: 'Qualifying' }), false);
	assert.equal(isAnswerFor(answer, { year: 2024, round: 5, session: 'Race' }), false);
	assert.equal(isAnswerFor(null, { year: 2024, round: 5, session: 'Race' }), false);
});

test('the race opens first, or the latest session before the race is run', () => {
	const practice = { name: 'Practice 1', session_type: 'practice' };
	const race = { name: 'Race', session_type: 'race' };
	assert.equal(defaultSession({ sessions: [practice, race] }), 'Race');
	assert.equal(defaultSession({ sessions: [practice] }), 'Practice 1');
	assert.equal(defaultSession(null), 'Race');
});

test('the calendar stands in when there is no session list, without races to come', () => {
	const schedule = [
		{ round: 1, race_name: 'First', date: '2026-03-01' },
		{ round: 2, race_name: 'Second', date: '2026-03-15' },
		{ round: 3, race_name: 'Later', date: '2026-12-01' },
		{ round: 4, race_name: 'No date' },
	];
	const events = listEvents([], schedule, 2026, new Date('2026-06-01'));
	assert.deepEqual(events.map((item) => item.round), [2, 1]);
	assert.equal(defaultSession(events[0]), 'Race');
	const history = [{ round: 9 }];
	assert.equal(listEvents(history, schedule, 2026), history);
});
