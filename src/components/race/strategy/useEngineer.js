'use client';

import { getEngineerCall, getMLPrediction, getRecommendation } from '@/lib/api/strategyApi';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useClock, useRace } from '../RaceProvider';

const SETTLE_MS = 350;
const quietly = (promise) => promise.catch(() => null);

/**
 * The engineer's call for one car against one rival. It is asked when you ask, and by itself
 * when the car or the rival changes while the race stands still. An older call stays on screen
 * with its lap, because it is still true for that lap.
 */
export function useEngineer(car, rival, lap, drivesOn = true) {
	const { race, year, round } = useRace();
	const playing = useClock((now) => now.playing);
	const [state, setState] = useState({ busy: false });
	const known = useRef(new Map());
	const latest = useRef(0);
	const canAsk = Boolean(car) && drivesOn && lap >= 1 && lap < race.totalLaps - 1;

	const ask = async () => {
		if (!canAsk) return;
		const key = `${car}-${rival}-${lap}`;
		const turn = ++latest.current;
		if (known.current.has(key)) {
			setState({ busy: false, ...known.current.get(key) });
			return;
		}
		setState((now) => ({ ...now, busy: true, error: null }));
		const about = { year, roundNum: round, driver: car, lap };
		try {
			const [answer, rules, model] = await Promise.all([
				getEngineerCall({ ...about, target: rival }),
				quietly(getRecommendation(about)),
				quietly(getMLPrediction(about)),
			]);
			const found = { answer, rules, model };
			known.current.set(key, found);
			if (latest.current === turn) setState({ busy: false, ...found });
		} catch (error) {
			if (latest.current === turn) setState({ busy: false, error, about: `${car}-${rival}` });
		}
	};

	const askByItself = useEffectEvent(() => {
		if (!playing) ask();
	});
	useEffect(() => {
		const timer = setTimeout(askByItself, SETTLE_MS);
		return () => clearTimeout(timer);
	}, [car, rival]);

	const { answer } = state;
	const fits = answer && answer.driver === car && (answer.target ?? null) === (rival ?? null);
	const error = state.about === `${car}-${rival}` ? state.error : null; // not the last car's
	return { ...state, error, answer: fits ? answer : null, rules: fits ? state.rules : null, model: fits ? state.model : null, ask, canAsk };
}
