/**
 * Opens pages in Chrome and reports what a visitor would notice: errors in the console, failed
 * requests, sideways scroll, broken pictures, jumps while loading and accessibility faults.
 *
 *   npm run check:pages                              # every page at 390, 1440 and 2000 px
 *   npm run check:pages -- /drivers /teams --widths=390
 *   --shots=<folder>   save a picture of each        --full   the whole page, not one screen
 *   --token=<file>     JSON file with a "token": also be signed in
 *   --base=<url>       default http://localhost:3000 --wait=<ms>  settle time, default 2500
 *
 * Ends with an error when anything is wrong. Needs both servers and an installed Chrome.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PAGES = [
	'/', '/?view=news', '/races', '/standings', '/drivers', '/drivers/max-verstappen', '/teams', '/teams/ferrari',
	'/compare', '/models', '/your-call/spain-2021', '/your-call/abu-dhabi-2021?call=stay', '/profile',
	'/races/2021/4', '/races/2021/4/replay', '/races/2021/4/laps', '/races/2021/4/strategy', '/races/2021/4/forecast',
	'/login', '/register', '/privacy', '/terms', '/sources', '/no-such-page',
];
const MAX_SHIFT = 0.05;
const AT_ONCE = 3;

const args = process.argv.slice(2);
const option = (name, fallback) =>
	args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
// Git Bash turns "/drivers" into a Windows path, so "drivers" works too.
const named = args.filter((arg) => !arg.startsWith('--')).map((page) => (page.startsWith('/') ? page : `/${page}`));
const base = option('base', 'http://localhost:3000');
const widths = option('widths', '390,1440,2000').split(',').map(Number);
const wait = Number(option('wait', 2500));
const shots = option('shots');
const token = option('token') && JSON.parse(readFileSync(option('token'), 'utf8')).token;
if (shots) mkdirSync(shots, { recursive: true });

/** Signs in once and gives what the browser then holds; the site limits how often anyone may sign in. */
async function signIn(browser) {
	const context = await browser.newContext();
	const door = await context.newPage();
	await door.goto(`${base}/privacy`);
	await door.evaluate((value) => localStorage.setItem('formulahub_access_token', value), token);
	await door.reload();
	await door.waitForFunction(() => document.cookie.includes('fh_in=1') && localStorage.getItem('formulahub_user'), null, { timeout: 15_000 });
	const held = await context.storageState();
	await context.close();
	return held;
}

async function check(browser, storageState, path, width) {
	const phone = width < 768;
	const context = await browser.newContext({
		viewport: { width, height: phone ? 844 : width > 1600 ? 1100 : 900 },
		isMobile: phone,
		hasTouch: phone,
		storageState,
	});
	await context.addInitScript(() => {
		window.shift = 0;
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
		}).observe({ type: 'layout-shift', buffered: true });
	});
	const page = await context.newPage();
	const faults = [];
	const expected404 = path === '/no-such-page';
	page.on('console', (message) => {
		if (message.type() !== 'error' || (expected404 && message.text().includes('404'))) return;
		faults.push(`console: ${message.text().slice(0, 220)}`);
	});
	page.on('pageerror', (error) => faults.push(`crash: ${error.message.slice(0, 220)}`));
	page.on('response', (response) => {
		if (response.status() >= 400 && !expected404) {
			faults.push(`${response.status()}: ${response.url().slice(0, 160)}`);
		}
	});
	try {
		await page.goto(base + path, { waitUntil: 'load', timeout: 60_000 });
		await page.waitForTimeout(wait);
		const seen = await page.evaluate(() => ({
			sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
			broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.currentSrc).map((i) => i.currentSrc),
			shift: window.shift,
			title: document.title,
			mains: document.querySelectorAll('main').length,
			h1: document.querySelectorAll('h1').length,
		}));
		if (seen.sideways > 1) faults.push(`scrolls sideways by ${seen.sideways} px`);
		for (const src of seen.broken) faults.push(`broken picture: ${src.slice(0, 160)}`);
		if (seen.shift > MAX_SHIFT) faults.push(`jumps while loading: ${seen.shift.toFixed(3)}`);
		if (seen.mains !== 1) faults.push(`${seen.mains} <main> elements`);
		if (seen.h1 !== 1) faults.push(`${seen.h1} <h1> elements`);
		await page.addScriptTag({ path: AXE });
		const { violations } = await page.evaluate(() => window.axe.run({ resultTypes: ['violations'] }));
		for (const { id, impact, nodes } of violations) {
			if (impact === 'serious' || impact === 'critical') {
				faults.push(`axe ${id} x${nodes.length}: ${nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ').slice(0, 260)}`);
			}
		}
		if (shots) {
			const name = path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home';
			await page.screenshot({ path: join(shots, `${name}-${width}.png`), fullPage: args.includes('--full') });
		}
	} catch (error) {
		faults.push(`could not finish: ${error.message.split('\n')[0]}`);
	}
	await context.close();
	return faults;
}

const jobs = (named.length ? named : PAGES).flatMap((path) => widths.map((width) => [path, width]));
const browser = await chromium.launch({ channel: 'chrome' });
const held = token ? await signIn(browser) : undefined;
let bad = 0;
await Promise.all(
	Array.from({ length: AT_ONCE }, async () => {
		for (let job = jobs.shift(); job; job = jobs.shift()) {
			const faults = [...new Set(await check(browser, held, ...job))];
			console.log(`${faults.length ? 'BAD ' : 'ok  '} ${job[0]} at ${job[1]}`);
			for (const fault of faults) console.log(`      ${fault}`);
			bad += faults.length ? 1 : 0;
		}
	})
);
await browser.close();
console.log(bad ? `\n${bad} page views need work.` : '\nEvery page view is clean.');
process.exitCode = bad ? 1 : 0;
