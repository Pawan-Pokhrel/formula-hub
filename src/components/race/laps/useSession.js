'use client';

import api, { SLOW_TIMEOUT_MS } from '@/lib/api/api';
import { raceFile } from '@/lib/race/load';
import { otherSession, raceSession } from '@/lib/race/session';
import { useCallback, useEffect, useState } from 'react';
import { useRace } from '../RaceProvider';

/** The race or another session of the weekend: { session, error, retry } while it loads. */
export function useSession(name) {
	const { replay: race, phase, year, round } = useRace();
	const [state, setState] = useState({});
	const [attempt, setAttempt] = useState(0);
	const key = `${name}-${phase}-${attempt}`;

	useEffect(() => {
		if (phase === 'loading') return undefined;
		const stop = new AbortController();
		const load = async () => {
			if (name !== 'Race') {
				const { data } = await api.get(`/races/${year}/${round}/sessions/${encodeURIComponent(name)}`, { signal: stop.signal, timeout: SLOW_TIMEOUT_MS });
				return otherSession(data.data, year);
			}
			const [result, sectors] = await Promise.all([
				api.get(`/races/${year}/${round}/result`, { signal: stop.signal }).then(
					({ data }) => data.data,
					(error) => {
						if (race) return null; // the replay knows the order too
						throw error;
					}
				),
				race && !race.resultOnly ? raceFile(race, 'sectors.json').catch(() => null) : null,
			]);
			return raceSession({ result, race: race?.resultOnly ? null : race, sectors, year });
		};
		load().then(
			(session) => !stop.signal.aborted && setState({ key, session }),
			(error) => !stop.signal.aborted && setState({ key, error })
		);
		return () => stop.abort();
	}, [key, name, phase, race, year, round]);

	const retry = useCallback(() => setAttempt((n) => n + 1), []);
	return state.key === key ? { ...state, retry } : { retry };
}

/** The sessions of this weekend, from the calendar. The race alone until it answers. */
export function useWeekend() {
	const { year, round } = useRace();
	const [names, setNames] = useState(['Race']);
	useEffect(() => {
		if (year < 2018) return undefined;
		const stop = new AbortController();
		api.get('/schedule/telemetry/history', { params: { year, limit: 40 }, signal: stop.signal })
			.then(({ data }) => {
				const event = data.data?.find((one) => one.round === round);
				const found = event?.sessions.filter((one) => one.status === 'completed').map((one) => one.name) ?? [];
				if (!stop.signal.aborted && found.includes('Race')) setNames(['Race', ...found.filter((one) => one !== 'Race').reverse()]);
			})
			.catch(() => {}); // the race is still there to look at
		return () => stop.abort();
	}, [year, round]);
	return names;
}

/** Speed traces of this race: null while they load, false when they don't arrive. */
export function useTraces(wanted) {
	const { replay: race } = useRace();
	const [traces, setTraces] = useState(null);
	const has = wanted && race?.header.traces;
	useEffect(() => {
		if (!has) return undefined;
		let gone = false;
		raceFile(race, 'traces.json').then((data) => !gone && setTraces(data.drivers), () => !gone && setTraces(false));
		return () => {
			gone = true;
		};
	}, [has, race]);
	return has ? traces : null;
}
