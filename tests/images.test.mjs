import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import { test } from 'node:test';
import { getCountryCode } from '../src/lib/circuits.js';
import { getDriverFace, getDriverImagePath } from '../src/lib/drivers.js';
import { currentImage } from '../src/lib/images.js';

const PUBLIC = 'public';
const names = (folder) => readdirSync(folder).map((file) => parse(file).name).sort();
function* files(folder) {
	for (const entry of readdirSync(folder, { withFileTypes: true })) {
		const path = join(folder, entry.name);
		if (entry.isDirectory()) yield* files(path);
		else yield path;
	}
}

test('every head shot has a face, and a driver without one asks for nothing', () => {
	const codes = names('assets/images/drivers').filter((name) => /^[A-Z]{3}$/.test(name));
	for (const code of codes) {
		for (const path of [getDriverFace(code), getDriverImagePath(code.toLowerCase())]) {
			assert.ok(existsSync(PUBLIC + path), path);
		}
	}
	for (const none of ['RAI', '', null]) assert.equal(getDriverFace(none), null);
});

test('every original has been converted: run "npm run images" if this fails', () => {
	for (const kind of ['cars', 'circuits', 'drivers', 'teams', 'tyre']) {
		assert.deepEqual(names(`public/images/${kind}`), names(`assets/images/${kind}`));
	}
});

test('every picture named in the code exists', () => {
	for (const path of files('src')) {
		for (const [image] of readFileSync(path, 'utf8').matchAll(/\/images\/[\w./-]+\.(?:avif|svg|png)/g)) {
			assert.ok(existsSync(PUBLIC + image), `${image} in ${path}`);
		}
	}
	for (const country of ['Portugal', 'Russia', 'Turkey', 'Monaco']) {
		assert.ok(existsSync(`public/images/flags/${getCountryCode(country)}.svg`), country);
	}
	const oldFlags = readFileSync('src/utils/flags.js', 'utf8').matchAll(/return '(\w+)'/g);
	for (const [, code] of oldFlags) assert.ok(existsSync(`public/images/flags/${code}.svg`), code);
});

test('no served picture is heavier than 80 KB', () => {
	for (const path of files('public/images')) {
		if (/logo\.png$/.test(path)) continue; // not used by any page
		assert.ok(statSync(path).size < 80 * 1024, path);
	}
});

test('activity saved with the old file names still finds its picture', () => {
	assert.equal(currentImage('/images/cars/2026ferraricarright.png'), '/images/cars/2026ferraricarright.avif');
	assert.equal(currentImage('https://example.com/a.png'), 'https://example.com/a.png');
	assert.equal(currentImage(null), null);
});
