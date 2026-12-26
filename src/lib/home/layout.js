/** The blocks of the signed-in home page: which there are, their order and how they share rows. */
export const BLOCKS = [
	{ id: 'season', title: 'The season now', note: 'Race weekend or champion', whole: true },
	{ id: 'favourites', title: 'Your favourites', note: 'Drivers and teams you follow', whole: true },
	{ id: 'points', title: 'Title fight', note: 'Points after every round', share: 2 },
	{ id: 'last-race', title: 'Last race', note: 'The first ten', share: 1 },
	{ id: 'continue', title: 'Continue', note: 'What you opened last', share: 1 },
	{ id: 'news', title: 'News', note: 'Five headlines', share: 1 },
];
export const DEFAULT_LAYOUT = Object.freeze({ order: BLOCKS.map(({ id }) => id), hidden: [] });

const known = (list) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => BLOCKS.some((block) => block.id === id));

/** What was kept, without names we no longer have, and with new blocks in their usual place. */
export function cleanLayout(kept) {
	const order = known(kept?.order);
	for (const [at, { id }] of BLOCKS.entries()) if (!order.includes(id)) order.splice(at, 0, id);
	return { order, hidden: known(kept?.hidden) };
}

export function moveBlock(order, id, step) {
	const from = order.indexOf(id);
	const to = from + step;
	if (from < 0 || to < 0 || to >= order.length) return order;
	const next = [...order];
	[next[from], next[to]] = [next[to], next[from]];
	return next;
}

/**
 * The blocks to draw as { id, span } on a grid of six. Two that can share a row do; one left
 * alone takes all of it, so no order leaves a hole.
 */
export function placeBlocks({ order, hidden }) {
	const shown = order.filter((id) => !hidden.includes(id)).map((id) => BLOCKS.find((block) => block.id === id));
	const placed = [];
	for (let i = 0; i < shown.length; i++) {
		const [one, two] = [shown[i], shown[i + 1]];
		if (one.whole || !two || two.whole) {
			placed.push({ id: one.id, span: 6 });
			continue;
		}
		const span = (6 * one.share) / (one.share + two.share);
		placed.push({ id: one.id, span }, { id: two.id, span: 6 - span });
		i += 1;
	}
	return placed;
}

/**
 * How many columns the favourite cards get, so every number of them ends with a full row.
 * A team is twice as wide as a driver; `more` is the "add" tile beside one or two of them.
 */
export function favouriteSpans(drivers, teams) {
	const units = drivers + 2 * teams;
	if (units <= 2) return { columns: 12, driver: 3, team: 6, more: 12 - 3 * units };
	if (units === 3) return { columns: 12, driver: 4, team: 8, more: 0 };
	if (units === 4) return { columns: 12, driver: 3, team: 6, more: 0 };
	if (units === 5) return { columns: 10, driver: 2, team: 4, more: 0 };
	if (drivers === 2) return { columns: 12, driver: 2, team: 4, more: 0 };
	if (drivers === 4 && teams === 1) return { columns: 12, driver: 4, team: 8, more: 0 };
	return { columns: 12, driver: drivers === 3 ? 4 : 3, team: 6, more: 0 };
}
