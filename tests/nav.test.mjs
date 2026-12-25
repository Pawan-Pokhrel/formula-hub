import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageKind } from '../src/lib/nav.js';

test('the kind of a page never says which driver, team or race', () => {
	const kinds = {
		'/': 'home',
		'/races': 'races',
		'/races/2021/4/replay': 'replay',
		'/races/2021/4': 'other',
		'/drivers': 'drivers',
		'/drivers/lewis-hamilton': 'driver',
		'/teams/ferrari': 'team',
		'/your-call/spain-2021': 'your-call',
		'/profile': 'other',
	};
	for (const [path, kind] of Object.entries(kinds)) assert.equal(pageKind(path), kind, path);
});
