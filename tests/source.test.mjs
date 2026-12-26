import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** House rules that are easy to break by hand. Each names what to use instead. */
const NEVER = [
	[/prefers-reduced-motion|useReducedMotion/, 'the site has its own motion switch: useMotion() or calm:'],
	[/transition-all\b|transition:\s*all\b/, 'name what moves: transition-ui, transition-[translate,opacity]'],
	[/behavior:\s*['"]smooth|scroll-behavior:\s*smooth|scroll-smooth/, 'Windows switches it off: glideTo()'],
	[/animate-fade-in/, 'a dead class that hides the page: Arrivals'],
	[/from ['"](axios|react-hot-toast)['"]/, 'lib/api/request and lib/toast'],
	[/animate-(pulse|ping|bounce)/, 'nothing moves for ever: Slot for loading'],
];

function* files(folder) {
	for (const name of readdirSync(folder)) {
		const path = join(folder, name);
		if (statSync(path).isDirectory()) yield* files(path);
		else if (/\.(js|css)$/.test(name)) yield path;
	}
}

test('the source keeps the house rules', () => {
	const broken = [];
	for (const path of files('src')) {
		readFileSync(path, 'utf8')
			.split('\n')
			.forEach((line, index) => {
				if (/^\s*(\*|\/\/|\/\*)/.test(line)) return;
				for (const [rule, instead] of NEVER) {
					// It only offers the switch to people whose system asks for less motion.
					if (rule === NEVER[0][0] && path.endsWith('MotionPrompt.js')) continue;
					if (rule.test(line)) broken.push(`${path}:${index + 1} ${line.trim().slice(0, 90)} → ${instead}`);
				}
			});
	}
	assert.deepEqual(broken, []);
});

test('team colours live in one file', () => {
	const teamColours = /#(27F4D2|E8002D|3671C6|FF8000|6692FF|FF87BC|64C4FF|229971)\b/i;
	const elsewhere = [...files('src')].filter((path) => !/lib[\\/]teams\.js$/.test(path) && teamColours.test(readFileSync(path, 'utf8')));
	assert.deepEqual(elsewhere, []);
});
