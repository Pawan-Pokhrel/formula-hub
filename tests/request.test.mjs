import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { request } from '../src/lib/api/request.js';

let server;
let base;
before(async () => {
	server = createServer((req, res) => {
		if (req.url.startsWith('/slow')) return; // never answers
		if (req.url === '/empty') return res.writeHead(204).end();
		if (req.url === '/refused') return res.writeHead(422).end('{"detail":"No"}');
		if (req.url === '/broken') return res.writeHead(502).end('<html>');
		let body = '';
		req.on('data', (part) => (body += part));
		req.on('end', () => res.end(JSON.stringify({ url: req.url, type: req.headers['content-type'] ?? null, body })));
	});
	await new Promise((ready) => server.listen(0, ready));
	base = `http://localhost:${server.address().port}`;
});
after(() => {
	server.closeAllConnections();
	server.close();
});

test('parameters that are not set are left out', async () => {
	const { data } = await request('GET', `${base}/x`, { params: { year: 2021, lap: undefined, a: null, off: false } });
	assert.equal(data.url, '/x?year=2021&off=false');
	assert.equal(data.type, null);
});

test('JSON goes out as JSON, and a form keeps its own type', async () => {
	const json = await request('POST', `${base}/x`, { data: { a: 1 } });
	assert.deepEqual([json.data.type, json.data.body], ['application/json', '{"a":1}']);
	const form = new FormData();
	form.set('a', '1');
	assert.match((await request('POST', `${base}/x`, { data: form })).data.type, /^multipart\/form-data; boundary=/);
	assert.deepEqual((await request('POST', `${base}/x`, { data: null })).data.body, '');
});

test('an empty answer is not an error', async () => {
	assert.equal((await request('GET', `${base}/empty`)).status, 204);
});

test('each failure says what kind it was', async () => {
	await assert.rejects(request('GET', `${base}/refused`), (e) => e.response.status === 422 && e.response.data.detail === 'No');
	await assert.rejects(request('GET', `${base}/broken`), (e) => e.response.status === 502 && e.response.data === '<html>');
	await assert.rejects(request('GET', `${base}/slow`, { timeout: 40 }), { code: 'ECONNABORTED' });
	await assert.rejects(request('GET', 'http://localhost:1/'), { code: 'ERR_NETWORK' });
	const stop = new AbortController();
	setTimeout(() => stop.abort(), 20);
	await assert.rejects(request('GET', `${base}/slow`, { signal: stop.signal, timeout: 5000 }), { code: 'ERR_CANCELED', name: 'CanceledError' });
});
