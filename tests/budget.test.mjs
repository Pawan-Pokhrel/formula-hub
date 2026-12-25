import assert from 'node:assert/strict';
import test from 'node:test';
import { filesInHtml, filesInManifest, overBudget, templateOf } from '../scripts/check-budget.mjs';

test('a page is charged for its scripts, styles and fonts, once each', () => {
	const html = `
		<link rel="stylesheet" href="/_next/static/chunks/a.css"/>
		<link rel="preload" as="font" href="/_next/static/media/f.woff2"/>
		<link rel="preload" as="script" href="/_next/static/chunks/b.js"/>
		<script src="/_next/static/chunks/b.js" async=""></script>
		<script src="/_next/static/chunks/old.js" noModule=""></script>
		<img src="/images/x.avif"/>`;
	assert.deepEqual(
		[...filesInHtml(html)],
		['static/chunks/a.css', 'static/media/f.woff2', 'static/chunks/b.js']
	);
});

test('a page made on request is charged for what the build lists for it', () => {
	const script = `(() => {
		const p = "static/chunks/";
		const m = { entryJSFiles: { a: [p + "x.js"], b: [p + "x.js", p + "y.js"] },
			entryCSSFiles: { a: [{ path: p + "z.css", inlined: false }] } };
		(globalThis.__RSC_MANIFEST ??= {})["/drivers/[slug]/page"] = m;
	})();`;
	assert.deepEqual(
		[...filesInManifest(script)],
		['static/chunks/x.js', 'static/chunks/y.js', 'static/chunks/z.css']
	);
});

test('pages from one template share a limit', () => {
	const templates = ['/drivers/[slug]', '/teams/[slug]'];
	assert.equal(templateOf('/teams/ferrari', templates), '/teams/[slug]');
	assert.equal(templateOf('/teams', templates), '/teams');
});

test('one KB over fails, and so does a page nobody gave a limit', () => {
	const limits = { '/': { js: 160, css: 20 } };
	assert.deepEqual(overBudget({ '/': { js: 160, css: 20 } }, limits), []);
	assert.match(overBudget({ '/': { js: 161, css: 20 } }, limits)[0], /js is 161 KB, the limit is 160/);
	assert.match(overBudget({ '/new': { js: 1, css: 1 } }, limits)[0], /\/new has no limit/);
});
