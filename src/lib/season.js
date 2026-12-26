/** Reading a season from /standings/season/{year}: tables after any round, results, search. */
import { origin } from './nationality.js';

// Jolpica's letters for a car that was not classified.
const LETTERS = { R: 'Ret', D: 'DSQ', W: 'DNS', N: 'NC', E: 'EX', F: 'DNQ' };

/** "3" becomes "3", "R" becomes "Ret". Null when the driver was not in the race. */
export function resultText(text) {
	if (!text) return null;
	return /^\d+$/.test(text) ? text : (LETTERS[text] ?? text);
}

/** Took the start. Somebody entered who didn't (W, F) has a result too, but drove no race. */
export const started = (item) => Boolean(item?.finish_text) && item.finish_text !== 'W' && item.finish_text !== 'F';

/** What a result was: win, podium, points, finish or out. */
export function resultKind(item) {
	if (!item?.finish_text) return null;
	if (!item.finish) return 'out';
	if (item.finish === 1) return 'win';
	if (item.finish <= 3) return 'podium';
	return item.points > 0 ? 'points' : 'finish';
}

export const shortRace = (name) => String(name || '').replace(/ Grand Prix\b/, '');

/** "442", "12.5", and a dash for what we don't know. Never a zero in its place. */
export function points(value) {
	if (value === null || value === undefined) return '–';
	return Number(value).toLocaleString('en-GB', { maximumFractionDigits: 2 });
}

/** Can this table be shown after any round, or only at the end? */
export const hasRounds = (rows) => rows.some((row) => row.rounds.some((item) => item.total !== null));

/**
 * The championship after one round, first place first. Without `round`, or when the points by
 * round are not known, it is the published table.
 */
export function tableAfter(rows, round) {
	const live = round && hasRounds(rows);
	const placed = rows
		.map((row) => {
			const until = live ? row.rounds.filter((item) => item.round <= round) : row.rounds;
			const now = until.at(-1);
			return {
				...row,
				place: live ? (now?.place ?? null) : row.position,
				total: live ? (now?.total ?? null) : row.points,
				winsSoFar: until.filter((item) => item.finish === 1 || item.finishes?.includes(1)).length,
				recent: until.filter((item) => item.finish_text || item.finishes).slice(-5),
			};
		})
		.filter((row) => row.place !== null)
		.sort((a, b) => a.place - b.place);
	const leader = placed[0]?.total ?? 0;
	return placed.map((row, index) => ({
		...row,
		gap: index ? leader - row.total : 0,
		ahead: index ? placed[index - 1].total - row.total : 0,
	}));
}

/** Lower case, without accents. */
export const plain = (text) =>
	String(text || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Every word has to match a name, number, code, team or country: "44", "hulkenberg", "britain". */
export function searchDrivers(drivers, query) {
	const words = plain(query).split(/\s+/).filter(Boolean);
	if (!words.length) return drivers;
	return drivers.filter((driver) => {
		const { country, words: more } = origin(driver.nationality);
		const text = plain([driver.fullName, driver.code, driver.teamName, driver.nationality, country, more].join(' '));
		return words.every((word) => (/^\d+$/.test(word) ? String(driver.number) === word : text.includes(word)));
	});
}

/** One driver against another in the same races: who finished and who started ahead. */
export function headToHead(a, b) {
	const others = new Map(b.map((item) => [item.round, item]));
	const score = { races: [0, 0], grid: [0, 0], both: 0 };
	for (const mine of a) {
		const theirs = others.get(mine.round);
		if (!started(mine) || !started(theirs)) continue;
		score.both += 1;
		if (mine.finish !== theirs.finish && (mine.finish || theirs.finish)) {
			score.races[(mine.finish ?? 99) < (theirs.finish ?? 99) ? 0 : 1] += 1;
		}
		if (mine.grid !== theirs.grid) score.grid[(mine.grid ?? 99) < (theirs.grid ?? 99) ? 0 : 1] += 1;
	}
	return score;
}

/** Seasons from the first with a place on, and an empty one for every year away, so a line breaks. */
export function withGaps(seasons) {
	const known = seasons.slice(Math.max(0, seasons.findIndex((season) => season.place)));
	const byYear = new Map(known.map((season) => [season.year, season]));
	const from = known[0]?.year;
	return Array.from({ length: known.length ? known.at(-1).year - from + 1 : 0 }, (_, i) => byYear.get(from + i) ?? { year: from + i, place: null });
}

/** What a driver did in one team's car, for those who drove for two in a season. */
export function forTeam(driver, teamId) {
	const raced = (driver?.rounds ?? []).filter((item) => item.team_id === teamId && started(item));
	const places = raced.map((item) => item.finish).filter(Boolean);
	return {
		races: raced.length,
		wins: places.filter((place) => place === 1).length,
		podiums: places.filter((place) => place <= 3).length,
		best: places.length ? Math.min(...places) : null,
	};
}

/** "2021–2024, 2026" for a list of years. */
export function yearSpans(years) {
	const spans = [];
	for (const year of years) {
		const last = spans.at(-1);
		if (last && last[1] === year - 1) last[1] = year;
		else spans.push([year, year]);
	}
	return spans.map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`)).join(', ');
}
