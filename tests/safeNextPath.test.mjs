import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSafeNextPath } from '../src/lib/auth/safeNextPath.js';

const HOME = '/dashboard';

test('keeps paths on this site, with their query and hash', () => {
	for (const path of ['/track', '/track?year=2021&round=4', '/drivers/max-verstappen#wins', '/']) {
		assert.equal(getSafeNextPath(path), path);
	}
});

test('refuses every way of leaving the site', () => {
	for (const path of [
		'//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', '\\\\evil.com',
		'https://evil.com', 'javascript:alert(1)', '/.//evil.com', '/x/..//evil.com', ' //evil.com',
	]) {
		assert.equal(getSafeNextPath(path), HOME, JSON.stringify(path));
	}
});

test('never loops back to the sign-in pages', () => {
	for (const path of ['/login', '/login?next=/track', '/Register', '/login/', '/x/../login', '/login#a']) {
		assert.equal(getSafeNextPath(path), HOME, path);
	}
});

test('handles a missing value and a custom fallback', () => {
	assert.equal(getSafeNextPath(null), HOME);
	assert.equal(getSafeNextPath(['/track']), HOME);
	assert.equal(getSafeNextPath('//evil.com', ''), '');
});
