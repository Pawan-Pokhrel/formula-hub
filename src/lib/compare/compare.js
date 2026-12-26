/** The Compare page's rules: its address, who is on each side, and who was ahead where. */
import { surnameOf } from '../race/names.js';
import { points, resultText, started } from '../season.js';
import { getTeam } from '../teams.js';

const FIRST_SEASON = 1950;

const one = (value) => (Array.isArray(value) ? value[0] : value) ?? '';
const plain = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

/** The address, with anything we can't use replaced by the default. Old shared links still work. */
export function readComparison(query, thisYear) {
	const yearOf = (value, otherwise) => {
		const year = Number(one(value));
		return Number.isInteger(year) && year >= FIRST_SEASON && year <= thisYear ? year : otherwise;
	};
	const career = one(query.view) === 'career';
	// The other pages call it `season`.
	const year = yearOf(query.year ?? query.season, thisYear);
	return {
		isTeam: ['constructors', 'teams'].includes(one(query.type)),
		career,
		year,
		// In a career comparison each side can come from its own season: Senna and Hamilton.
		yearB: career ? yearOf(query.yearb, year) : year,
		round: !career && /^\d{1,2}$/.test(one(query.round)) ? Number(one(query.round)) : null,
		a: one(query.a),
		b: one(query.b),
	};
}

/** The same choices as an address. The defaults are left out, the season never is. */
export function comparisonHref({ isTeam, career, year, yearB, round, a, b }, page = '/compare') {
	const query = new URLSearchParams();
	const add = (key, value) => value && query.set(key, value);
	add('type', isTeam ? 'teams' : '');
	add('view', career ? 'career' : '');
	add('year', year);
	add('yearb', career && yearB !== year ? yearB : '');
	add('round', career ? '' : round);
	add('a', a);
	add('b', b);
	return `${page}?${query}`;
}

/** What stands for someone in the address: "HAM", or "senna" for a driver without a code. */
export const keyOf = (row) => row.code ?? row.id;

/** The row an address means, by code, id or any spelling of a name. */
export function findRow(rows, wanted, year) {
	const key = plain(wanted);
	if (!key) return null;
	const isTeam = !('code' in (rows[0] ?? {}));
	const names = (row) => [row.code, row.id, row.slug, row.name, isTeam ? row.team_name : row.driver_name].map(plain);
	const team = isTeam ? getTeam(wanted, year)?.id : null;
	return rows.find((row) => names(row).includes(key)) ?? rows.find((row) => team && getTeam(row.name, year)?.id === team) ?? null;
}

/**
 * The two to compare. Someone who isn't in the chosen season is replaced by the best placed one
 * who isn't already on the other side.
 */
export function pickPair(rowsA, rowsB, { a, b, year, yearB }) {
	const left = findRow(rowsA, a, year);
	let right = findRow(rowsB, b, yearB);
	if (left && right?.id === left.id) right = null;
	const first = left ?? rowsA.find((row) => row.id !== right?.id) ?? null;
	return [first, right ?? rowsB.find((row) => row.id !== first?.id) ?? null];
}

/** 0 when the first place is better, 1 when the second is, null when neither is. No place is last. */
const ahead = (a, b) => ((a || null) === (b || null) ? null : (a || 99) < (b || 99) ? 0 : 1);

/** A team's weekends, as its better car had them: { round, finish, finish_text, grid, cars, … }. */
export function teamRounds(team, drivers) {
	return team.rounds.map((item) => {
		const cars = drivers
			.flatMap((driver) => driver.rounds.filter((mine) => mine.round === item.round && mine.team_id === team.id && mine.finish_text).map((mine) => ({ ...mine, name: driver.name, code: driver.code })))
			.sort((a, b) => (a.finish ?? 99) - (b.finish ?? 99));
		const grids = cars.map((car) => car.grid).filter(Boolean);
		return { ...item, cars, finish: cars[0]?.finish ?? null, finish_text: cars[0]?.finish_text ?? null, grid: grids.length ? Math.min(...grids) : null };
	});
}

/** Every race both were entered for, with who finished, started and scored ahead: 0, 1 or null. Nobody loses a race they didn't start. */
export function duels(a, b) {
	const others = new Map(b.map((item) => [item.round, item]));
	return a.flatMap((mine) => {
		const theirs = others.get(mine.round);
		if (!mine.finish_text || !theirs?.finish_text) return [];
		if (!started(mine) || !started(theirs)) return [{ round: mine.round, a: mine, b: theirs, race: null, grid: null, points: null, both: false }];
		const scored = mine.points === theirs.points || mine.points === null || theirs.points === null ? null : mine.points > theirs.points ? 0 : 1;
		return [{ round: mine.round, a: mine, b: theirs, race: ahead(mine.finish, theirs.finish), grid: ahead(mine.grid, theirs.grid), points: scored, both: true }];
	});
}

/** [times the first was ahead, times the second was]. */
export const count = (list, what) => [0, 1].map((side) => list.filter((duel) => duel[what] === side).length);

function secondsBehind(car) {
	if (car.position === 1) return 0;
	if (!car.time || !/^\+?[\d:.]+$/.test(car.time)) return null;
	return car.time
		.replace('+', '')
		.split(':')
		.reduce((total, part) => total * 60 + Number(part), 0);
}

/** Official gap between two classified cars in a race result: seconds, else laps, else places. */
export function raceGap(first, second) {
	const [front, back] = first.position < second.position ? [first, second] : [second, first];
	const laps = (front.laps ?? 0) - (back.laps ?? 0);
	if (laps > 0) return `${laps} ${laps === 1 ? 'lap' : 'laps'}`;
	const [a, b] = [secondsBehind(front), secondsBehind(back)];
	if (a !== null && b !== null) {
		const all = b - a;
		return all < 60 ? `${all.toFixed(3)} s` : `${Math.floor(all / 60)} min ${(all % 60).toFixed(3)} s`;
	}
	const places = back.position - front.position;
	return `${places} ${places === 1 ? 'place' : 'places'}`;
}

/** "P3", or why there is no place: "Ret", "DSQ", "DNS". */
export const placeText = (item) => (item?.finish ? `P${item.finish}` : (resultText(item?.finish_text) ?? '–'));

/** Only the races both started. */
export const together = (list) => list.filter((duel) => duel.both);

/** "Hamilton" for a driver, the whole name for a team. */
export const shortName = (row, isTeam) => (isTeam ? row.name.replace(/ (F1 Team|Racing)$/, '') : surnameOf(row.name, row.code));

/** Stands in for a missing photo: the number they raced with, else three letters of the name. */
export const badgeOf = (row, isTeam) => row.number ?? row.code ?? shortName(row, isTeam).slice(0, 3).toUpperCase();

const share = (part, all) => (all ? `${((part / all) * 100).toFixed(1)}%` : '–');
export const rate = (part, all) => (all && part !== null && part !== undefined ? { value: (part / all) * 100, text: share(part, all) } : { value: null, text: null });

/** A season in one sentence, only from what is known. */
export function seasonStory([a, b], names, list, { over, year }) {
	const [wonA, wonB] = count(list, 'race');
	const scored = a.points !== null && b.points !== null;
	const gap = a.points - b.points;
	const richer = gap >= 0 ? 0 : 1;
	const by = points(Math.abs(gap));
	const unit = Math.abs(gap) === 1 ? 'point' : 'points';
	const score =
		!scored ? `There was no championship for them in ${year}`
		: gap === 0 ? `They ${over ? `ended ${year}` : 'are'} level on points` : `${names[richer]} ${over ? `ended ${year}` : 'is'} ${by} ${unit} ahead of ${names[1 - richer]}`;
	const races = together(list).length;
	if (!races) return `${score}. They were never in the same race that season.`;
	const ofRaces = `of the ${races} ${races === 1 ? 'race' : 'races'} they were both in`;
	if (wonA === wonB) return `${score}. Each finished ahead of the other ${wonA === 1 ? 'once' : `${wonA} times`}.`;
	const better = wonA > wonB ? 0 : 1;
	const most = Math.max(wonA, wonB);
	if (gap === 0 || !scored) return `${score}. ${names[better]} finished ahead in ${most} ${ofRaces}.`;
	return better === richer ? `${score}, and finished ahead in ${most} ${ofRaces}.` : `${score}, but ${names[better]} finished ahead in ${most} ${ofRaces}.`;
}

const PLACES = { 1: 'won', 2: 'finished second', 3: 'finished third' };
const finished = (item) => PLACES[item.finish] ?? `finished ${item.finish}th`.replace(/(?<!1)1th$/, '1st').replace(/(?<!1)2th$/, '2nd').replace(/(?<!1)3th$/, '3rd');

/** One race in one sentence. */
export function raceStory(names, duel, items) {
	if (!duel) {
		const missing = names.filter((_, i) => !items[i]?.finish_text);
		return missing.length === 2 ? 'Neither was in this race.' : `${missing[0]} was not in this race.`;
	}
	const { a, b, race } = duel;
	const [ranA, ranB] = [started(a), started(b)];
	if (!ranA && !ranB) return 'Neither started this race.';
	if (!ranA || !ranB) {
		const [out, other, item] = ranB ? [names[0], names[1], b] : [names[1], names[0], a];
		return `${out} did not start. ${other} ${item.finish ? finished(item) : 'was not classified'}.`;
	}
	if (race === null) return 'Neither reached the finish.';
	const [front, back] = race === 0 ? [a, b] : [b, a];
	const [first, second] = race === 0 ? names : [names[1], names[0]];
	if (!back.finish) return `${first} ${finished(front)}. ${second} was not classified.`;
	const places = back.finish - front.finish;
	return `${first} ${finished(front)}, ${places} ${places === 1 ? 'place' : 'places'} ahead of ${second}.`;
}

/** Two careers in one sentence. */
export function careerStory([a, b], names) {
	const titles = [a.world_championships, b.world_championships];
	const word = (n) => `${n} ${n === 1 ? 'title' : 'titles'}`;
	const won = (row, name) => `${name} has won ${row.career_wins || 'none'} of ${row.career_entries} races${row.career_wins ? ` (${share(row.career_wins, row.career_entries)})` : ''}`;
	const first =
		titles[0] === titles[1] ?
			titles[0] ? `Both have ${word(titles[0])}`
			:	'Neither has a title'
		: `${names[titles[0] > titles[1] ? 0 : 1]} has ${word(Math.max(...titles))} and ${names[titles[0] > titles[1] ? 1 : 0]} ${Math.min(...titles) || 'none'}`;
	return `${first}. ${won(a, names[0])}, ${won(b, names[1])}.`;
}
