/**
 * One session for the Laps page, whichever source it comes from: who drove, in what order, and
 * every lap. Times are seconds; a missing one is null, never zero.
 */
import { getDriverName } from '../drivers.js';
import { getTeamColor, getTeamName } from '../teams.js';
import { surnameOf } from './names.js';

/** "1:26.209", "0:31.698" or 86.2 to seconds. */
export function toSeconds(value) {
	if (value === null || value === undefined || value === '') return null;
	const found = /^(?:(\d+):)?(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(String(value).trim());
	if (!found) return null;
	const [, a, b, seconds] = found;
	const [hours, minutes] = b === undefined ? [0, a] : [a, b];
	return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(seconds);
}

const person = (row, year) => {
	const name = getDriverName(row.driver_name);
	return {
		id: row.driver_code ?? row.driver_name,
		code: row.driver_code,
		name,
		surname: surnameOf(name, row.driver_code),
		team: getTeamName(row.team_name, year),
		color: getTeamColor(row.team_name, year),
	};
};

/** What a result row says instead of a place: "Out", "DSQ", "DNS". "Lapped" without a place took the flag too far behind. */
const NOT_PLACED = { R: 'Out', D: 'DSQ', E: 'DSQ', W: 'DNS', F: 'DNQ', N: 'NC' };

/** The race: official result, laps from the replay when there is one. */
export function raceSession({ result, race, sectors, year }) {
	const winnerLaps = result?.[0]?.laps;
	const people =
		result ?
			result.map((row) => ({
				...person(row, year),
				place: NOT_PLACED[row.result] ? null : row.position,
				label: (row.result === 'R' && row.status === 'Lapped' ? 'NC' : NOT_PLACED[row.result]) ?? String(row.position ?? '–'),
				grid: row.grid || null,
				// Some sources give a lapped car a time as well, which looks like a small gap.
				gap: (!NOT_PLACED[row.result] || row.status === 'Lapped') && row.laps < winnerLaps ? `+${winnerLaps - row.laps} ${winnerLaps - row.laps === 1 ? 'lap' : 'laps'}` : (row.time ?? row.status),
				points: row.points,
			}))
		:	race.cars
				.map((car) => race.drivers[car])
				.sort((a, b) => (a.finish ?? 99) - (b.finish ?? 99))
				.map((driver) => {
					const label = { DNF: 'Out', DNS: 'DNS', DSQ: 'DSQ' }[driver.status];
					return { ...driver, id: driver.code, place: label ? null : driver.finish, label: label ?? String(driver.finish ?? '–'), gap: null };
				});
	const laps = new Map();
	for (const { id } of people) {
		if (!race || !race.cars.includes(id)) continue;
		const own = sectors?.[id];
		laps.set(
			id,
			race.lapsOf(id).map((lap, i) => ({ ...lap, sectors: [0, 1, 2].map((s) => own?.[s]?.[i] ?? null) }))
		);
	}
	return finish({ kind: 'race', name: 'Race', people, laps });
}

/** "0:01.430" behind the winner is a gap, "+1.430"; whoever stopped has a reason there instead. */
function sprintGap({ position, time, status }) {
	const seconds = toSeconds(time);
	if (seconds === null) return /lap/i.test(time ?? '') ? time : (status ?? null);
	return position === 1 ? time : `+${seconds >= 60 ? `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(3).padStart(6, '0')}` : seconds.toFixed(3)}`;
}

/** Practice, qualifying and sprints, as our server keeps them. */
export function otherSession(data, year) {
	const kind = data.session.name.startsWith('Practice') ? 'practice' : data.session.name === 'Sprint' ? 'sprint' : 'qualifying';
	const people = data.rows.map((row) => ({
		...person(row, year),
		place: row.position,
		label: kind === 'sprint' && toSeconds(row.time) === null && !/lap/i.test(row.time ?? '') ? 'Out' : String(row.position ?? '–'),
		gap: kind === 'sprint' ? sprintGap(row) : (row.gap_to_pole ?? row.gap_to_best),
		parts: [row.q1, row.q2, row.q3],
	}));
	const laps = new Map(
		people.map(({ id }) => [
			id,
			(data.laps[id] ?? []).map((lap) => ({
				lap: lap.lap,
				time: lap.lap_time_sec,
				sectors: [lap.sector1, lap.sector2, lap.sector3].map(toSeconds),
				// Our server fills in a time where the source has none. Sessions kept earlier don't say so.
				estimated: lap.estimated ?? !(lap.sector1 && lap.sector2 && lap.sector3),
				compound: lap.compound,
				age: lap.tyre_life,
				stint: lap.stint,
				inLap: lap.pit_in,
				outLap: lap.pit_out,
			})),
		])
	);
	return finish({ kind, name: data.session.name, people, laps });
}

const least = (values) => values.reduce((low, value) => (value !== null && value !== undefined && (low === null || value < low) ? value : low), null);

/** Adds each driver's bests and the best of everyone. */
function finish(session) {
	const own = new Map();
	for (const [id, rows] of session.laps) {
		const timed = rows.filter((row) => !row.estimated);
		const lap = timed.filter((row) => row.time).reduce((best, row) => (!best || row.time < best.time ? row : best), null);
		own.set(id, { lap: lap?.time ?? null, on: lap?.lap ?? null, sectors: [0, 1, 2].map((s) => least(timed.map((row) => row.sectors[s]))) });
	}
	const all = [...own.values()];
	return {
		...session,
		hasLaps: all.some((one) => one.lap !== null),
		own,
		best: { lap: least(all.map((one) => one.lap)), sectors: [0, 1, 2].map((s) => least(all.map((one) => one.sectors[s]))) },
	};
}

/** 'best' for the best of everyone, 'own' for the driver's own best, else ''. */
export const rate = (value, overall, own) => (value === null || value === undefined ? '' : value === overall ? 'best' : value === own ? 'own' : '');

/** Outside the race most laps are slow on purpose: only those near the best one matter. */
const PUSH_LAP = 1.03;

/** A range for the lap chart that keeps normal laps readable; pit laps and safety cars leave it. */
export function lapRange(rows, race = true) {
	const times = rows.filter((row) => row.time && !row.inLap && !row.outLap).map((row) => row.time).sort((a, b) => a - b);
	if (!times.length) return null;
	const low = times[0];
	if (!race) return [Math.floor((low - 0.3) * 2) / 2, Math.ceil(low * PUSH_LAP * 2) / 2];
	const usual = times[Math.floor(times.length * 0.82)];
	return [Math.floor((low - 0.3) * 2) / 2, Math.ceil(Math.max(usual + 1, low + 3) * 2) / 2];
}

/** Flag periods as laps, for the bands behind a chart. */
export const flagBands = (race) =>
	race.flags
		.filter((flag) => ['Red', 'SC', 'VSC'].includes(flag.type) && flag.from < race.lapStarts[race.totalLaps])
		.map((flag) => ({ from: race.lapAt(flag.from), to: Math.max(race.lapAt(flag.from) + 0.6, race.lapAt(flag.to)), label: { Red: 'Red flag', SC: 'Safety car', VSC: 'VSC' }[flag.type], color: flag.type === 'Red' ? 'var(--color-flag-red)' : 'var(--color-flag-sc)' }));
