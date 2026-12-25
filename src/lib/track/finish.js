/**
 * The end of a race: when each car took the flag, and how the official result
 * differs from the order at the line. Pure functions only.
 */

function stopped(info) {
	return ['DNF', 'DNS'].includes(info?.status) || (info?.status === 'DSQ' && info.retired_at_sec != null);
}

/** Whether the replay knows when each car crossed the line. Older ones only know the winner. */
export function hasLineTimes(data) {
	return Object.values(data?.strategy_driver_laps || {}).some((rows) => rows.at(-1)?.end_sec != null);
}

/**
 * `{ HAM: 5588 }`: the first replay second at which each car has taken the flag.
 * A car disqualified after the race took the flag too; one that stopped did not.
 */
export function finishSeconds(data) {
	const flag = Number(data?.lap_starts?.[data?.info?.total_laps]);
	const lastSecond = Math.floor(Number(data?.info?.duration_sec) || 0);
	const out = {};
	if (!Number.isFinite(flag)) return out;
	for (const [abbr, info] of Object.entries(data.drivers || {})) {
		if (stopped(info)) continue;
		const rows = data.strategy_driver_laps?.[abbr] || [];
		// Replays made before lap ends were stored only know when the winner finished.
		const end = Number(rows[rows.length - 1]?.end_sec ?? flag);
		out[abbr] = Math.min(Math.ceil(Math.max(flag, end)), lastSecond);
	}
	return out;
}

function lapsDown(info, totalLaps) {
	const down = totalLaps - Number(info?.laps_completed);
	return down > 0 ? `+${down} lap${down === 1 ? '' : 's'}` : null;
}

/** Gap to the winner at the line: "+15.841", "+1 lap", or "" for the first car. */
export function gapAtLine(entry, info, totalLaps) {
	if (!entry || entry.position === 1) return '';
	const laps = lapsDown(info, totalLaps);
	if (laps) return laps;
	return entry.gapLeader == null ? '' : `+${Number(entry.gapLeader).toFixed(3)}`;
}

/**
 * The official podium, and the cars placed lower in the result than at the line
 * (time penalties, mostly, but the data does not say why). Without line times
 * the gaps and the order at the line are not known, so only the result is given.
 */
export function raceResult(data, finalBoard) {
	const totalLaps = data?.info?.total_laps;
	const drivers = data?.drivers || {};
	const timed = hasLineTimes(data);
	const atLine = (finalBoard || []).filter((entry) => entry.finished);
	const result = atLine
		.filter((entry) => drivers[entry.abbr]?.status !== 'DSQ' && drivers[entry.abbr]?.finish_position)
		.map((entry) => ({
			abbr: entry.abbr,
			official: drivers[entry.abbr].finish_position,
			atLine: entry.position,
			gap: timed ? gapAtLine(entry, drivers[entry.abbr], totalLaps) : '',
		}))
		.sort((a, b) => a.official - b.official);
	return {
		podium: result.slice(0, 3),
		dropped: result.filter((car) => timed && car.official > car.atLine),
		disqualified: atLine
			.filter((entry) => timed && drivers[entry.abbr]?.status === 'DSQ')
			.map((entry) => ({ abbr: entry.abbr, atLine: entry.position })),
	};
}
