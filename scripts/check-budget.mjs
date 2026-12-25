/**
 * Weighs every page of the finished build and fails when one is over its limit.
 *
 *   npm run build && npm run budget
 *   npm run budget -- --set     # take today's sizes as the new limits
 *
 * Counted per page, gzipped: the scripts and styles it needs before it works, and the fonts
 * it preloads. Limits are in scripts/budget.json, in KB. They only go down: use --set after
 * making something lighter, and say why in the commit when a limit has to go up.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIMITS = join(root, 'scripts/budget.json');
const KINDS = ['js', 'css', 'fonts'];

const kb = (bytes) => Math.ceil(bytes / 1024);

function* files(folder) {
	for (const entry of readdirSync(folder, { withFileTypes: true })) {
		const path = join(folder, entry.name);
		if (entry.isDirectory()) yield* files(path);
		else yield path;
	}
}

/** The files a page's HTML asks for straight away. */
export function filesInHtml(html) {
	const found = new Set();
	for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/g)) {
		if (/\bnomodule\b/i.test(tag)) continue; // only for browsers too old for this site
		const url = tag.match(/(?:src|href)="\/_next\/(static\/[^"?]+)/)?.[1];
		if (url) found.add(decodeURIComponent(url));
	}
	return found;
}

/** The files the build lists for a page: the manifest is a script that fills in one global. */
export function filesInManifest(script) {
	const sandbox = {};
	runInNewContext(script, sandbox);
	const [page] = Object.values(sandbox.__RSC_MANIFEST);
	return new Set([
		...Object.values(page.entryJSFiles).flat(),
		...Object.values(page.entryCSSFiles)
			.flat()
			.map((file) => file.path),
	]);
}

/** "/teams/[slug]" for "/teams/ferrari": pages made from one template share a limit. */
export function templateOf(page, templates) {
	const parts = page.split('/');
	return (
		templates.find((template) => {
			const wanted = template.split('/');
			return (
				wanted.length === parts.length && wanted.every((part, i) => part.startsWith('[') || part === parts[i])
			);
		}) ?? page
	);
}

/** Every number over its limit, and every page without one. */
export function overBudget(sizes, limits) {
	const problems = [];
	for (const [page, size] of Object.entries(sizes)) {
		if (!limits[page]) {
			problems.push(`${page} has no limit yet. Run "npm run budget -- --set".`);
			continue;
		}
		for (const [kind, value] of Object.entries(size)) {
			if (value > limits[page][kind]) {
				problems.push(`${page}: ${kind} is ${value} KB, the limit is ${limits[page][kind]} KB.`);
			}
		}
	}
	return problems;
}

function measure() {
	const build = join(root, '.next');
	const app = join(build, 'server/app');
	const weights = new Map();
	const weigh = (file) => {
		if (!weights.has(file)) {
			const path = join(build, file);
			// Fonts are compressed already.
			const bytes = file.endsWith('.woff2') ? statSync(path).size : gzipSync(readFileSync(path)).length;
			weights.set(file, bytes);
		}
		return weights.get(file);
	};
	const total = (list, ending) =>
		kb([...list].filter((f) => f.endsWith(ending)).reduce((sum, f) => sum + weigh(f), 0));
	const all = (list) => ({ js: total(list, '.js'), css: total(list, '.css'), fonts: total(list, '.woff2') });

	const templates = Object.values(
		JSON.parse(readFileSync(join(build, 'app-path-routes-manifest.json'), 'utf8'))
	).filter((page) => page.includes('['));
	const sizes = {};
	for (const path of files(app)) {
		if (!path.endsWith('.html')) continue;
		const name = relative(app, path).split(sep).join('/').replace(/\.html$/, '');
		if (name.split('/').some((part) => part.startsWith('_'))) continue;
		const page = templateOf(name === 'index' ? '/' : `/${name}`, templates);
		const size = all(filesInHtml(readFileSync(path, 'utf8')));
		for (const kind of KINDS) size[kind] = Math.max(size[kind], sizes[page]?.[kind] ?? 0);
		sizes[page] = size;
	}

	// A page rendered on request leaves no HTML; the build lists what it loads.
	const { rootMainFiles } = JSON.parse(readFileSync(join(build, 'build-manifest.json'), 'utf8'));
	for (const page of templates.filter((name) => !sizes[name])) {
		const manifest = join(app, page, 'page_client-reference-manifest.js');
		if (!existsSync(manifest)) continue;
		sizes[page] = all(new Set([...rootMainFiles, ...filesInManifest(readFileSync(manifest, 'utf8'))]));
		sizes[page].fonts = sizes['/'].fonts;
	}

	const pictures = [...files(join(root, 'public/images'))].map((path) => statSync(path).size);
	sizes['(all pictures)'] = {
		total: kb(pictures.reduce((sum, size) => sum + size, 0)),
		largest: kb(Math.max(...pictures)),
	};
	return Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
}

function main() {
	if (!existsSync(join(root, '.next/BUILD_ID'))) {
		console.error('There is no finished build. Run "npm run build" first.');
		process.exit(1);
	}
	const sizes = measure();
	if (process.argv.includes('--set')) {
		writeFileSync(LIMITS, `${JSON.stringify(sizes, null, '\t')}\n`);
		console.log(`Limits set for ${Object.keys(sizes).length} entries.`);
		return;
	}
	const limits = existsSync(LIMITS) ? JSON.parse(readFileSync(LIMITS, 'utf8')) : {};
	for (const [page, size] of Object.entries(sizes)) {
		const numbers = Object.entries(size).map(([k, v]) => `${k} ${v}/${limits[page]?.[k] ?? '-'}`.padEnd(16));
		console.log(page.padEnd(18), numbers.join(' '));
	}
	const problems = overBudget(sizes, limits);
	if (problems.length) {
		console.error(`\nOver the limit:\n  ${problems.join('\n  ')}`);
		process.exit(1);
	}
	console.log('\nEvery page is within its limit (KB, gzipped).');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
