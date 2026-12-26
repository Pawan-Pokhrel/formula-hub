/** The official result beside the order in which the cars crossed the line. */
export function resultOf(race) {
	const { drivers, end, totalLaps } = race;
	const board = race.board(end) ?? [];
	// Without line times the order at the line isn't known, only the result.
	const timed = race.cars.some((car) => race.lapsOf(car).at(-1)?.end);
	const rows = board
		.filter((row) => row.finished)
		.map((row) => {
			const driver = drivers[row.id];
			const down = totalLaps - driver.lapsDone;
			const gap =
				row.position === 1 || !timed ? ''
				: down > 0 ? `+${down} ${down === 1 ? 'lap' : 'laps'}`
				: row.gapLeader === null ? ''
				: `+${row.gapLeader.toFixed(3)}`;
			return { car: row.id, atLine: row.position, official: driver.finish, disqualified: driver.status === 'DSQ', gap };
		});
	// Places at the line without those who were disqualified later, or a penalty hides behind them.
	const crossed = rows.filter((row) => !row.disqualified).map((row) => row.car);
	const counted = rows.filter((row) => !row.disqualified && row.official).sort((a, b) => a.official - b.official);
	const laps = race.cars.filter((car) => drivers[car].status !== 'DSQ').flatMap((car) => race.lapsOf(car).map((lap) => ({ ...lap, car })));
	return {
		/** The fastest lap that counts: a disqualified car's doesn't. */
		fastest: laps.reduce((best, lap) => (lap.time && !lap.estimated && (!best || lap.time < best.time) ? lap : best), null),
		podium: counted.slice(0, 3),
		dropped: timed ? counted.filter((row) => row.official > crossed.indexOf(row.car) + 1) : [],
		disqualified: timed ? rows.filter((row) => row.disqualified) : [],
	};
}
