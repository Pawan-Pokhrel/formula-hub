/** What the lap-time model's measured error means, in words. Null when it was never measured. */
export function describeAccuracy(evaluation) {
	const steady = evaluation?.steady;
	if (!(steady?.mae > 0) || !(steady.mae_last_lap > 0)) return null;
	const laps = steady.laps.toLocaleString('en-GB');
	return {
		mae: steady.mae,
		p90: steady.p90,
		lastLap: steady.mae_last_lap,
		beatsLastLap: steady.mae < steady.mae_last_lap,
		source: `Measured on ${laps} normal laps from ${evaluation.races} races (${evaluation.seasons.join(', ')}), each predicted without having learned from that race.`,
	};
}

/** The same for one replayed race, where pit and safety car laps count too. */
export function describeRaceAccuracy(replay) {
	if (replay?.mae_sec == null) return null;
	const parts = [`Off by ${replay.mae_sec.toFixed(2)}s a lap on average over these laps`];
	if (replay.mae_last_lap_sec != null) {
		parts.push(`copying the last lap: ${replay.mae_last_lap_sec.toFixed(2)}s`);
	}
	return {
		text: parts.join(', '),
		note:
			'Pit stops and safety car laps are included.' +
			(replay.model_saw_season ?
				' The model trained on this season, so this may look better than it is.'
			:	''),
	};
}
