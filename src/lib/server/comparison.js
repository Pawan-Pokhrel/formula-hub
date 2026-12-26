import 'server-only';
import { keyOf, pickPair, readComparison, teamRounds } from '@/lib/compare/compare';
import { CURRENT_SEASON } from '@/lib/teams';
import { cache } from 'react';
import { readApi } from './data';
import { getSeason, keepFor } from './story';

const season = cache(getSeason);

/** Who is compared, with their seasons. `choice` is the address, complete and corrected. */
export async function getComparison(query) {
	const wanted = readComparison(query, CURRENT_SEASON);
	const { isTeam, career, year, yearB, round } = wanted;
	const [story, storyB] = await Promise.all([season(year), season(yearB)]);
	const table = isTeam ? 'teams' : 'drivers';
	const [a, b] = pickPair(story?.[table] ?? [], storyB?.[table] ?? [], wanted);
	const race = round ? (story?.rounds.find((item) => item.round === round && item.done) ?? null) : null;
	const withRounds = (row) => row && (isTeam && !career ? { ...row, rounds: teamRounds(row, story.drivers) } : row);
	return {
		story,
		storyB,
		a: withRounds(a),
		b: withRounds(b),
		choice: { isTeam, career, year, yearB, race, round: race?.round ?? null, a: a && keyOf(a), b: b && keyOf(b) },
	};
}

/** The season's counts for both: poles, top tens, average finish and retirements. */
export async function getSeasonCounts(a, b, { isTeam, year }) {
	const table = isTeam ? 'constructors' : 'drivers';
	const name = isTeam ? 'team_name' : 'driver_name';
	const answer = await readApi(`/standings/${table}/compare?${new URLSearchParams({ year, scope: 'season', left: a[name], right: b[name] })}`, keepFor(year));
	const find = (row) => answer?.[table]?.find((item) => item[name] === row[name]) ?? null;
	return answer && [find(a), find(b)];
}

/** Both whole careers. A career that is still going on changes with every race. */
export async function getCareers(a, b, { isTeam, year, yearB }) {
	const table = isTeam ? 'constructors' : 'drivers';
	const id = isTeam ? 'constructor_id' : 'driver_id';
	const [rowsA, rowsB] = await Promise.all([year, yearB].map((at) => readApi(`/standings/${table}/career?year=${at}`)));
	const pair = [rowsA?.find((row) => row[id] === a.id), rowsB?.find((row) => row[id] === b.id)];
	return pair.every(Boolean) ? pair : null;
}

export const getRaceResult = (year, round) => readApi(`/races/${year}/${round}/result`, keepFor(year));

/** Whether the race has pages of its own: older seasons have results only. */
/** 'laps' when that race has lap times to look at, 'result' when only its result is known, or null. */
export async function racePage(year, round) {
	const race = (await readApi(`/races/${year}`))?.find((one) => one.round === round);
	return race ? (race.has_laps ? 'laps' : 'result') : null;
}

