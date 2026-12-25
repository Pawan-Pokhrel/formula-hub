/**
 * Overtake odds belong to a completed lap, not to a moment. The server works them
 * out from what was known when the leader finished that lap, and gives each pair
 * the time at which both cars had finished it (`known_at_sec`).
 *
 * Pure functions only; `useOvertakeOdds` does the fetching.
 */

// Before this lap the model has no pace to compare (same as FIRST_LAP on the server).
export const FIRST_ODDS_LAP = 2;

/** Laps whose odds can be on screen: this one, and the one before for cars still finishing it. */
export function lapsWithOdds(lap, totalLaps, horizon) {
	return [lap, lap - 1].filter((n) => n >= FIRST_ODDS_LAP && n + horizon <= totalLaps);
}

export function oddsKey(lap, attacker, target) {
	return attacker && target ? `${lap}|${attacker}|${target}` : `${lap}`;
}

/**
 * Newest odds already known for each neighbouring pair, keyed "attacker>target".
 * `answers` are server answers, newest lap first. A pair the newest lap has no odds for
 * (a car on its way into the pits, say) loses the older ones.
 */
export function knownOdds(answers, timeSec) {
	const known = new Map();
	for (const answer of answers) {
		for (const pair of answer?.adjacent_pairs || []) {
			const key = `${pair.attacker_driver}>${pair.target_driver}`;
			if (pair.known_at_sec <= timeSec && !known.has(key)) {
				known.set(key, { ...pair, lap: answer.lap });
			}
		}
		for (const pair of answer?.adjacent_without_odds || []) {
			const key = `${pair.attacker_driver}>${pair.target_driver}`;
			if (pair.known_at_sec <= timeSec && !known.has(key)) known.set(key, null);
		}
	}
	for (const [key, pair] of known) if (!pair) known.delete(key);
	return known;
}

/** Newest known odds for the pair the user picked, or null. */
export function knownSelectedOdds(answers, timeSec) {
	const answer = answers.find(
		(a) => (a?.selected_pair?.known_at_sec ?? a?.selected_pair_known_at_sec ?? Infinity) <= timeSec
	);
	return answer?.selected_pair ? { ...answer.selected_pair, lap: answer.lap } : null;
}

/** Why there are no odds right now, or null when there can be. */
export function whyNoOdds(lap, totalLaps, horizon) {
	if (lap < FIRST_ODDS_LAP) return `Odds start once lap ${FIRST_ODDS_LAP} is complete.`;
	if (!lapsWithOdds(lap, totalLaps, horizon).length) {
		return `Fewer than ${horizon} laps left, so there is nothing more to predict.`;
	}
	return null;
}
