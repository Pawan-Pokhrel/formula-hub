import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { getCircuitDrawing, getCircuitOutline, getCountryCode } from '../src/lib/circuits.js';

test('every drawing file is used, and every listed drawing exists', () => {
	for (const file of readdirSync('public/images/circuits')) {
		const [id, kind] = file.split('.');
		assert.equal(getCircuitDrawing({ circuit_id: id }), `/images/circuits/${file}`);
		assert.equal(getCircuitOutline(id), kind === 'svg' ? `/images/circuits/${file}` : null);
	}
	assert.equal(getCircuitDrawing({ circuit: { circuit_id: 'madring' } }), '/images/circuits/madring.avif');
});

test('a circuit without a drawing gets none, whatever the race is called', () => {
	assert.equal(getCircuitDrawing({ race_name: 'Bahrain Grand Prix', circuit: { circuit_id: 'sepang' } }), null);
	assert.equal(getCircuitDrawing({ event: 'Spanish Grand Prix' }), null);
	assert.equal(getCircuitDrawing(null), null);
});

test('flags are ours or none', () => {
	for (const country of ['Spain', 'United Kingdom', 'United Arab Emirates', 'Saudi Arabia', 'Monaco']) {
		assert.ok(existsSync(`public/images/flags/${getCountryCode(country)}.svg`), country);
	}
	assert.equal(getCountryCode('Atlantis'), null);
	assert.equal(getCountryCode(undefined), null);
});
