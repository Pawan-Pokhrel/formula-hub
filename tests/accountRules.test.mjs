import assert from 'node:assert/strict';
import test from 'node:test';
import { findProblems, onlyDigits, PASSWORD_RULE, refusalCode, rules, serverProblems } from '../src/lib/auth/rules.js';
import { timeAgo } from '../src/lib/timeAgo.js';

const refused = (detail) => ({ message: 'Request failed', response: { data: { detail } } });

test('any real name and email is accepted', () => {
	for (const name of ['Zoë', 'O’Brien-Ødegård', '周冠宇', 'X']) assert.equal(rules.name(name), undefined, name);
	for (const email of [' me@mail.com ', 'a.b+c@sub.example.co.uk']) assert.equal(rules.email(email), undefined, email);
	for (const email of ['', 'me', 'me@mail', 'me@.com', 'a b@mail.com']) assert.ok(rules.email(email), email);
});

test('a password is measured the way the server does it', () => {
	assert.equal(rules.newPassword('a quiet green engine'), undefined);
	assert.equal(rules.newPassword('short'), PASSWORD_RULE);
	assert.equal(rules.newPassword('a'.repeat(72)), undefined);
	// 40 letters, but 80 bytes.
	assert.equal(rules.newPassword('é'.repeat(40)), PASSWORD_RULE);
	// An old password only has to be there.
	assert.equal(rules.password('short'), undefined);
});

test('a code pastes with spaces and words around it', () => {
	assert.equal(onlyDigits('Your code: 123 456.'), '123456');
	assert.equal(rules.code('123 456'), undefined);
	assert.ok(rules.code('12345'));
});

test('findProblems names only the fields with a problem', () => {
	const found = findProblems({ email: rules.email, password: rules.password }, { email: 'me@mail.com' });
	assert.deepEqual(Object.keys(found), ['password']);
});

test('a refusal lands on its field, and otherwise on the form', () => {
	const fields = ['email', 'username'];
	assert.deepEqual(serverProblems(refused({ field: 'username', message: 'Taken.' }), fields), { username: 'Taken.' });
	assert.deepEqual(serverProblems(refused({ field: 'elsewhere', message: 'No.' }), fields), { form: 'No.' });
	assert.deepEqual(serverProblems(refused([{ loc: ['body', 'username'], msg: 'Too short.' }]), fields), { username: 'Too short.' });
	assert.match(serverProblems(refused([{ loc: ['body', 'email'], msg: 'value is not a valid…' }]), fields).email, /example\.com/);
	assert.ok(serverProblems(refused([{ loc: ['body', 'other'], msg: 'x' }]), fields).form);
	assert.deepEqual(serverProblems(new Error('The server could not be reached.'), fields), { form: 'The server could not be reached.' });
	assert.equal(refusalCode(refused({ code: 'CONNECT_GOOGLE' })), 'CONNECT_GOOGLE');
	assert.equal(refusalCode(new Error('x')), undefined);
});

test('timeAgo speaks plainly', () => {
	const now = Date.parse('2026-12-26T12:00:00Z');
	assert.equal(timeAgo('2026-12-26T11:59:40Z', now), 'just now');
	assert.equal(timeAgo('2026-12-26T09:00:00Z', now), '3 hours ago');
	assert.equal(timeAgo('2026-12-25T11:00:00Z', now), 'yesterday');
	assert.equal(timeAgo('nonsense', now), '');
});
