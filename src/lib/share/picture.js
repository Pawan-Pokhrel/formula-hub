import 'server-only';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export const SIZE = { width: 1200, height: 630 };
const DAY = 86400;

const once = (make) => {
	const kept = new Map();
	return (key) => {
		if (!kept.has(key)) kept.set(key, make(key));
		return kept.get(key);
	};
};

const font = once((file) => readFile(join(process.cwd(), 'src/lib/share/fonts', file)));

// A driver is shown to the waist, as on their page.
const PORTRAIT = { width: 460, height: 620, fit: 'cover', position: 'top' };
const WHOLE = { width: 1100, height: 700, fit: 'inside', withoutEnlargement: true };

/** One of our own pictures as PNG, because the picture maker can't read AVIF. Null when it's missing. */
export const picture = once(async (path) => {
	if (!path) return null;
	try {
		const file = await readFile(join(process.cwd(), 'public', path));
		const { data, info } = await sharp(file).resize(path.includes('/drivers/') ? PORTRAIT : WHOLE).png().toBuffer({ resolveWithObject: true });
		return { src: `data:image/png;base64,${data.toString('base64')}`, width: info.width, height: info.height };
	} catch {
		return null;
	}
});

/** The line of a circuit, from its drawing. */
export const circuitLine = once(async (path) => {
	if (!path) return null;
	try {
		return / d="([^"]+)"/.exec(await readFile(join(process.cwd(), 'public', path), 'utf8'))?.[1] ?? null;
	} catch {
		return null;
	}
});

/** Turns a drawing into the picture other sites show beside a link. Kept briefly when `whole` is false: something could not be read. */
export async function shareImage(element, { whole = true } = {}) {
	const [hero, script, text] = await Promise.all(['Sora-ExtraBold.ttf', 'Yellowtail-Regular.ttf', 'Poppins-SemiBold.ttf'].map(font));
	const drawn = new ImageResponse(element, {
		...SIZE,
		fonts: [
			{ name: 'Poppins', data: text, weight: 600 },
			{ name: 'Sora', data: hero, weight: 800 },
			{ name: 'Yellowtail', data: script, weight: 400 },
		],
	});
	// As PNG a picture with a photo is about 600 KB, more than some chat apps accept.
	const jpeg = await sharp(await drawn.arrayBuffer()).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
	return new Response(jpeg, {
		headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': whole ? `public, max-age=3600, s-maxage=${DAY}, stale-while-revalidate=${7 * DAY}` : 'public, max-age=60' },
	});
}
