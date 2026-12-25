import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeAccuracy, describeRaceAccuracy } from '../src/lib/predictAccuracy.js';

const evaluation = {
	seasons: [2021],
	races: 21,
	steady: { laps: 18512, mae: 0.921, p90: 2.056, mae_last_lap: 0.51 },
};

test('says when copying the last lap is closer', () => {
	const text = describeAccuracy(evaluation);
	assert.equal(text.beatsLastLap, false);
	assert.match(text.source, /18,512 normal laps from 21 races \(2021\), each predicted without/);
	const better = { ...evaluation, steady: { ...evaluation.steady, mae: 0.462 } };
	assert.equal(describeAccuracy(better).beatsLastLap, true);
});

test('an error that was not measured is not made up', () => {
	for (const none of [null, undefined, {}, { steady: {} }]) assert.equal(describeAccuracy(none), null);
	assert.equal(describeRaceAccuracy({ mae_sec: null }), null);
});

test('a race the model trained on says so', () => {
	const race = { mae_sec: 2.8, mae_last_lap_sec: 3.13, model_saw_season: true };
	assert.equal(describeRaceAccuracy(race).text, 'Off by 2.80s a lap on average over these laps, copying the last lap: 3.13s');
	assert.match(describeRaceAccuracy(race).note, /trained on this season/);
	assert.doesNotMatch(describeRaceAccuracy({ ...race, model_saw_season: false }).note, /trained/);
});
