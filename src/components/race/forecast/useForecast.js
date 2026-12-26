'use client';

import { getForecast, getScorecard } from '@/lib/api/predictionApi';
import { useCallback, useEffect, useState } from 'react';
import { useRace } from '../RaceProvider';

/** The model's answers for the whole race, and its marks on races it never saw. */
export function useForecast() {
	const { year, round } = useRace();
	const [state, setState] = useState({});
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		const stop = new AbortController();
		getForecast(year, round, stop.signal)
			.then((forecast) => setState((now) => ({ ...now, forecast, error: null })))
			.catch((error) => !stop.signal.aborted && setState((now) => ({ ...now, error })));
		// The page works without the marks.
		getScorecard().then((card) => !stop.signal.aborted && setState((now) => ({ ...now, card }))).catch(() => {});
		return () => stop.abort();
	}, [year, round, attempt]);
	const retry = useCallback(() => {
		setState((now) => ({ ...now, error: null }));
		setAttempt((n) => n + 1);
	}, []);
	return { ...state, retry };
}
