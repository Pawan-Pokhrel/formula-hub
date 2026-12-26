/**
 * Makes every icon from our own mark, a slanted Fh: src/app/icon.svg for browser tabs, and
 * scripts/icon-large.svg, with a chequered flag running into the h, for home screens.
 *
 *   node scripts/icons.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const small = readFileSync('src/app/icon.svg', 'utf8');
const large = readFileSync('scripts/icon-large.svg', 'utf8');
// Phones cut their own corners, and a maskable icon may lose a tenth on every side.
const square = large.replace('rx="15" ', '').replace(/<rect id="edge"[^>]*>/, '');
const maskable = square.replace('viewBox="0 0 64 64"', 'viewBox="-8 -8 80 80"').replace('id="shape" width="64" height="64"', 'id="shape" x="-8" y="-8" width="80" height="80"');

const png = (source, size) => sharp(Buffer.from(source), { density: (72 * size) / 32 }).resize(size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico is a short list followed by the pictures, which may be PNG. */
async function ico(sizes) {
	const pictures = await Promise.all(sizes.map((size) => png(small, size)));
	const head = Buffer.alloc(6 + 16 * sizes.length);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(sizes.length, 4);
	let at = head.length;
	sizes.forEach((size, i) => {
		const entry = 6 + 16 * i;
		head.writeUInt8(size, entry);
		head.writeUInt8(size, entry + 1);
		head.writeUInt16LE(1, entry + 4);
		head.writeUInt16LE(32, entry + 6);
		head.writeUInt32LE(pictures[i].length, entry + 8);
		head.writeUInt32LE(at, entry + 12);
		at += pictures[i].length;
	});
	return Buffer.concat([head, ...pictures]);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('src/app/favicon.ico', await ico([16, 32, 48]));
writeFileSync('src/app/apple-icon.png', await png(square, 180));
writeFileSync('public/icons/icon-192.png', await png(large, 192));
writeFileSync('public/icons/icon-512.png', await png(large, 512));
writeFileSync('public/icons/icon-maskable-512.png', await png(maskable, 512));
