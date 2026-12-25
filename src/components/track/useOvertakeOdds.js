'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getOvertakeProbabilities } from '@/lib/api/trackApi';
import {
	knownOdds,
	knownSelectedOdds,
	lapsWithOdds,
	oddsKey,
	whyNoOdds,
} from '@/lib/track/odds';

// Wait this long before asking, so dragging the timeline does not ask for every lap it passes.
const SETTLE_MS = 150;
const NOTHING = { race: null, answers: {}, error: '' };

/**
 * Overtake odds for the replay, asked for once per completed lap (and once more when
 * the user picks a pair). Answers are kept, so going back asks for nothing.
 */
export function useOvertakeOdds({
	year,
	round,
	lap,
	totalLaps,
	horizon,
	timeSec,
	attacker,
	target,
}) {
	const race = year && round && totalLaps ? `${year}_${round}` : null;
	const [state, setState] = useState(NOTHING);
	const requests = useRef(null);

	useEffect(() => {
		if (!race) return;
		const controller = new AbortController();
		requests.current = { controller, asked: new Set() };
		return () => controller.abort();
	}, [race]);

	// Half a pair is no pair: the server compares two different cars.
	const isPair = Boolean(attacker && target && attacker !== target);
	const pairAttacker = isPair ? attacker : '';
	const pairTarget = isPair ? target : '';
	const laps = useMemo(
		() => (race ? lapsWithOdds(lap, totalLaps, horizon) : []),
		[race, lap, totalLaps, horizon]
	);

	useEffect(() => {
		if (!laps.length) return;
		const timer = setTimeout(() => {
			const { controller, asked } = requests.current;
			for (const oddsLap of laps) {
				const key = oddsKey(oddsLap, pairAttacker, pairTarget);
				if (asked.has(key)) continue;
				asked.add(key);
				getOvertakeProbabilities(year, round, {
					lap: oddsLap,
					topN: 1,
					attackerDriver: pairAttacker,
					targetDriver: pairTarget,
					signal: controller.signal,
				})
					.then((answer) => {
						if (controller.signal.aborted) return;
						setState((old) => ({
							race,
							error: '',
							answers: { ...(old.race === race ? old.answers : {}), [key]: answer },
						}));
					})
					.catch((err) => {
						if (controller.signal.aborted) return;
						console.error(err);
						asked.delete(key); // asked again on the next lap
						setState((old) => ({
							race,
							answers: old.race === race ? old.answers : {},
							error: err?.response?.data?.detail || 'The overtake odds could not be loaded.',
						}));
					});
			}
		}, SETTLE_MS);
		return () => clearTimeout(timer);
	}, [laps, pairAttacker, pairTarget, race, round, year]);

	const answers = state.race === race ? state.answers : NOTHING.answers;
	// With a pair picked, its answer also holds every neighbouring pair of that lap.
	const forLap = (oddsLap) =>
		answers[oddsKey(oddsLap, pairAttacker, pairTarget)] || answers[oddsKey(oddsLap)];
	const shown = laps.map(forLap).filter(Boolean);
	const forPair = laps.map((n) => answers[oddsKey(n, pairAttacker, pairTarget)]).filter(Boolean);
	const error = state.race === race ? state.error : '';

	return {
		adjacent: knownOdds(shown, timeSec),
		selected: isPair ? knownSelectedOdds(forPair, timeSec) : null,
		selectedMessage: isPair ? forPair[0]?.selected_pair_message || '' : '',
		sourceMode: shown[0]?.source_mode || '',
		loading: !error && forPair.length < laps.length,
		error,
		message: whyNoOdds(lap, totalLaps, horizon),
	};
}
