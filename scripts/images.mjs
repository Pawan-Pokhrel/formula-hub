/**
 * Makes the pictures the site serves (public/images) from the originals (assets/images).
 *
 *   npm run images
 *
 * Run it after adding or changing an original, and commit both. Next.js still resizes the
 * photos per screen; what it starts from is now small, and never larger than it is shown.
 */
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FROM = join(root, 'assets/images');
const TO = join(root, 'public/images');
const FLAGS_FROM = join(root, 'node_modules/country-flag-icons/3x2');

// Largest size each kind is shown at, doubled for sharp screens where the original allows it.
const photo = { quality: 62, effort: 4 };
const line = { quality: 70, effort: 4 };
const JOBS = [
	{ from: 'cars', to: 'cars', resize: { width: 1018 }, avif: photo },
	{ from: 'drivers', to: 'drivers', resize: { width: 600 }, avif: photo },
	// Head shots are the files named by a three-letter code.
	{ from: 'drivers', to: 'faces', only: /^[A-Z]{3}\.png$/, resize: { width: 96, height: 96, fit: 'cover', position: 'top' }, avif: photo },
	// The other circuits are lines drawn from our replays: scripts/circuit_outlines.py, backend.
	{ from: 'circuits', to: 'circuits', keep: true, only: /^(madring|shanghai|vegas)\.png$/, resize: { width: 1252 }, avif: line },
	{ from: 'teams', to: 'teams', resize: { width: 480, height: 320, fit: 'inside' }, avif: line },
	{ from: 'tyre', to: 'tyre', resize: { width: 96 }, avif: line },
	// The car behind the pages, without the badges that were on it. Darkened here, so the page
	// needs no extra layer over it; the brighter one is for the front page.
	{ from: '.', to: '.', only: /^stage-car\.png$/, name: 'stage', dim: 0.17, resize: { width: 1600 }, avif: { quality: 50, effort: 6 } },
	{ from: '.', to: '.', only: /^stage-car\.png$/, resize: { width: 1920 }, avif: { quality: 52, effort: 6 } },
];

// Our flag file names, and the ISO code each is drawn from (country-flag-icons, MIT).
const FLAGS = {
	arg: 'AR', aus: 'AU', aut: 'AT', aze: 'AZ', bel: 'BE', bhr: 'BH', bra: 'BR', can: 'CA', chn: 'CN',
	esp: 'ES', fin: 'FI', fra: 'FR', gbr: 'GB', ger: 'DE', hun: 'HU', ind: 'IN', ita: 'IT', jpn: 'JP',
	kor: 'KR', mex: 'MX', mon: 'MC', mys: 'MY', ned: 'NL', nzl: 'NZ', por: 'PT', qat: 'QA', rus: 'RU',
	sau: 'SA', sgp: 'SG', tha: 'TH', tur: 'TR', uae: 'AE', usa: 'US',
};

async function fresh(folder) {
	await rm(folder, { recursive: true, force: true });
	await mkdir(folder, { recursive: true });
}

async function convert({ from, to, only, keep = to === '.', resize, avif, name: rename, dim = 1 }) {
	const names = (await readdir(join(FROM, from))).filter((n) => (only ?? /\.png$/).test(n));
	if (!keep) await fresh(join(TO, to));
	let before = 0;
	let after = 0;
	const one = async (name) => {
		const source = join(FROM, from, name);
		const { size } = await sharp(source)
			.resize({ ...resize, withoutEnlargement: true })
			.linear(dim, 0)
			.avif(avif)
			.toFile(join(TO, to, `${rename ?? parse(name).name}.avif`));
		before += (await stat(source)).size;
		after += size;
	};
	// A few at a time: quick, without filling the memory.
	for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(one));
	report(to === '.' ? 'background' : to, names.length, before, after);
	return after;
}

async function flags() {
	await fresh(join(TO, 'flags'));
	let after = 0;
	for (const [name, iso] of Object.entries(FLAGS)) {
		const svg = await readFile(join(FLAGS_FROM, `${iso}.svg`));
		await writeFile(join(TO, 'flags', `${name}.svg`), svg);
		after += svg.length;
	}
	report('flags', Object.keys(FLAGS).length, null, after);
	return after;
}

function report(kind, count, before, after) {
	const kb = (n) => `${Math.round(n / 1024).toLocaleString('en-GB')} KB`;
	console.log(kind.padEnd(12), String(count).padStart(3), before == null ? '' : `${kb(before)} ->`, kb(after));
}

let total = await flags();
for (const job of JOBS) total += await convert(job);
console.log(`Total ${(total / 1024 / 1024).toFixed(2)} MB`);
