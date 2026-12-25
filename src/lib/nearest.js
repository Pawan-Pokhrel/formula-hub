import { CURRENT_DRIVERS } from './drivers.js';
import { getTeams } from './teams.js';

/** How many letters to add, drop or change to get from one word to the other. */
function distance(a, b) {
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const next = [i];
		for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		row = next;
	}
	return row[b.length];
}

/** Our drivers or teams whose address looks most like this one: "/drivers/hamiltn". */
export function nearestPages(path, most = 3) {
	const [kind, asked] = decodeURIComponent(path).toLowerCase().split('/').filter(Boolean);
	const pages =
		kind === 'drivers' ? CURRENT_DRIVERS.map((one) => ({ name: one.fullName, slug: one.slug }))
		: kind === 'teams' ? getTeams().map((one) => ({ name: one.name, slug: one.slug }))
		: [];
	if (!asked) return [];
	return pages
		.map((page) => ({ ...page, href: `/${kind}/${page.slug}`, off: Math.min(...[page.slug, ...page.slug.split('-')].map((word) => distance(asked, word) / Math.max(asked.length, word.length))) }))
		.filter((page) => page.off <= 0.5)
		.sort((a, b) => a.off - b.off)
		.slice(0, most);
}
