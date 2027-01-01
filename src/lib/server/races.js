import 'server-only';
import { person, raceRows } from '@/lib/races/rows';
import { CURRENT_SEASON } from '@/lib/teams';
import { MINUTES, readApi } from './data';

const DAY = 24 * 60 * MINUTES;

/** The races of a season with our names and colours. Null when the server can't be asked. */
export async function getRaces(year) {
	const rows = await readApi(`/races/${year}`, { revalidate: MINUTES });
	return rows && raceRows(rows, year);
}

/** The published order of one race: { position, result, code, name, team, color, grid, points, time }. */
export async function getResult(year, round) {
	const rows = await readApi(`/races/${year}/${round}/result`, { revalidate: year < CURRENT_SEASON ? DAY : 5 * MINUTES });
	return rows && rows.map((row) => ({ ...person(year)(row), result: row.result, grid: row.grid, points: row.points, status: row.status }));
}

/**
 * The next race: { name, year, round, circuit_id, country, date, sessions, raceWeek, last, grid }.
 * `sessions` have the clock at the circuit too. Null when no race ahead is known.
 */
export async function getNextRace() {
	const [brief, stored] = await Promise.all([
		readApi('/schedule/current/weekend-brief', { extra: true }),
		readApi('/schedule/current/next', { revalidate: 15 * MINUTES }),
	]);
	const event = brief?.event;
	const known = event ? { ...event, sessions: brief.sessions } : brief?.next_event;
	const race = known?.sessions?.find((session) => session.session_type === 'race' || session.name === 'Race');
	const rows = brief?.session_results?.rows ?? [];
	if (known) {
		return {
			name: known.event,
			year: known.year,
			round: known.round,
			circuit_id: known.circuit_id,
			location: known.location,
			country: known.country,
			date: race?.start_utc ?? known.race_date_utc,
			sessions: known.sessions ?? [],
			raceWeek: Boolean(event),
			last: event && rows.length ? { name: brief.session_results.session_name, type: brief.session_results.session_type, rows: rows.slice(0, 10).map((row) => ({ ...person(known.year)(row), time: row.best_lap ?? row.time ?? null, gap: row.gap_to_best ?? row.gap_to_pole ?? null })) } : null,
			grid: event ? brief.starting_grid.slice(0, 20).map((row) => ({ ...person(known.year)(row), position: row.grid_position })) : [],
		};
	}
	if (!stored) return null;
	return {
		name: stored.race_name,
		year: new Date(stored.date).getUTCFullYear(),
		round: stored.round,
		circuit_id: stored.circuit?.circuit_id,
		location: stored.circuit?.location,
		country: stored.circuit?.country,
		date: stored.date,
		sessions: [],
		raceWeek: false,
		last: null,
		grid: [],
	};
}
