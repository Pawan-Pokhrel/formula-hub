// Jolpica's letters for a car that was not classified.
const NOT_CLASSIFIED = { R: 'Ret', D: 'DSQ', W: 'DNS', N: 'NC', E: 'EX', F: 'DNQ' };

/** Gives each driver in the standings their rounds, or an empty list when there are none. */
export function withRounds(standings, form) {
	const rounds = new Map((form || []).map((item) => [item.driver_code, item.rounds]));
	return (standings || []).map((driver) => ({
		...driver,
		rounds: rounds.get(driver.driver_code) || [],
	}));
}

/** The latest Grands Prix the driver entered, oldest first: "P1 P3 Ret P2". Null if none. */
export function recentForm(rounds, count = 5) {
	const entered = (rounds || []).filter((item) => item.finish_text);
	if (!entered.length) return null;
	return entered
		.slice(-count)
		.map(({ finish_text: text }) => (/^\d+$/.test(text) ? `P${text}` : NOT_CLASSIFIED[text] || text))
		.join(' ');
}

/**
 * Championship places won (or lost, below 0) over the last `count` rounds. Null when the
 * places are not known or there is no earlier round to compare with.
 */
export function placesGained(rounds, count = 5) {
	const known = (rounds || []).filter((item) => item.place != null);
	if (known.length < 2) return null;
	const from = known[Math.max(0, known.length - 1 - count)];
	return { places: from.place - known[known.length - 1].place, since: from.round };
}

/** A bar's true length in percent. */
export function share(value, whole) {
	const percent = (Number(value) / Number(whole)) * 100;
	return Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
}
