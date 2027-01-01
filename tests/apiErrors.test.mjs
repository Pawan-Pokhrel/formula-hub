import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endsSession, normalizeApiError } from '../src/lib/errors/normalizeApiError.js';

const failed = (response, code) => Object.assign(new Error('Request failed'), { response, code });

test('only a 401 ends the session', () => {
	assert.equal(endsSession(failed({ status: 401 })), true);
	for (const e of [failed({ status: 500 }), failed({ status: 429 }), failed({ status: 403 }), failed(undefined, 'ECONNABORTED'), undefined]) {
		assert.equal(endsSession(e), false);
	}
});

test('every failure gets a status, a kind and a readable message', () => {
	const timeout = normalizeApiError(failed(undefined, 'ECONNABORTED'));
	assert.deepEqual([timeout.status, timeout.kind], [0, 'timeout']);
	assert.match(timeout.message, /too long/);
	assert.equal(normalizeApiError(failed(undefined, 'ERR_NETWORK')).kind, 'offline');
	const server = normalizeApiError(failed({ status: 502, data: '<html>' }));
	assert.equal(server.kind, 'server');
	assert.match(server.message, /server had a problem/);
	assert.equal(normalizeApiError(failed({ status: 400, data: { detail: 'Email already registered' } })).message, 'Email already registered');
	const badValue = normalizeApiError(failed({ status: 422, data: { detail: [{ loc: ['body', 'lap'], msg: 'too big' }] } }));
	assert.match(badValue.message, /one of those values/);
});

test('a cancelled request is left alone', () => {
	const cancelled = failed(undefined, 'ERR_CANCELED');
	assert.equal(normalizeApiError(cancelled), cancelled);
	assert.equal(cancelled.kind, undefined);
});
