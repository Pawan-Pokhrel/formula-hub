'use client';

import { getOvertakeModelMetadata, getGenerationStatus, toggleTrackFavorite, triggerGeneration } from '@/lib/api/trackApi';
import { logActivity } from '@/lib/api/historyApi';
import { createClock } from '@/lib/race/clock';
import { loadRace } from '@/lib/race/load';
import toast from '@/lib/toast';
import { useLastRace } from '@/lib/useLastRace';
import { useStored } from '@/lib/useStored';
import { useAuth } from '@/providers/AuthProvider';
import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

const RaceContext = createContext(null);
const RESULTS_KEY = 'fh-results';
const MAX_CHOSEN = 4;
const ASK_EVERY_MS = 4000;

/** What the address asks for: ?t=5026 or ?lap=60, and ?drivers=HAM,VER. */
function fromAddress() {
	const query = new URLSearchParams(location.search);
	return {
		second: Number(query.get('t')) || 0,
		lap: Number(query.get('lap')) || 0,
		cars: (query.get('drivers') ?? query.get('car') ?? '').toUpperCase().split(',').filter(Boolean),
	};
}

/**
 * One race for its four pages: the data, the clock and the chosen cars stay the same when you
 * move between Replay, Laps, Strategy and Forecast. `race` becomes a new object whenever more of
 * it has loaded; `replay` is the same race and never changes, for work that must start only once.
 */
export function RaceProvider({ year, round, row, children }) {
	const { isAuthenticated } = useAuth();
	const [state, setState] = useState({ phase: 'loading' });
	const [attempt, setAttempt] = useState(0);
	const [chosen, setChosen] = useState([]);
	const [picked, setPicked] = useState(null);
	const [saved, setSaved] = useState(row?.saved ?? false);
	// Results are hidden until the race gets there, unless this person asked to see them.
	const [showResults, setShowResults] = useStored(RESULTS_KEY, false);

	useEffect(() => {
		const stop = new AbortController();
		let clock;
		const wanted = fromAddress();
		(async () => {
			try {
				const startOf = (race) => wanted.second || (wanted.lap > 1 ? Math.ceil(race.lapStarts[Math.min(wanted.lap, race.totalLaps) - 1] ?? 0) : 0);
				const { race, rest, want } = await loadRace(year, round, {
					signal: stop.signal,
					start: startOf,
					// More of the race is known: a new object, so everything that asked it asks again.
					onPart: () => setState((now) => (now.race ? { ...now, race: { ...now.race } } : now)),
				});
				clock = createClock({ end: race.end, isLoaded: race.isLoaded });
				const start = startOf(race);
				if (start) clock.seek(start);
				let seeks = -1;
				clock.subscribe(() => {
					if (clock.state.seeks === seeks) return;
					seeks = clock.state.seeks;
					want(clock.time);
				});
				want(clock.time);
				setChosen(wanted.cars.filter((car) => race.cars.includes(car)).slice(0, MAX_CHOSEN));
				setState({ phase: 'ready', race, replay: race, clock });
				rest.catch((error) => {
					if (!stop.signal.aborted) setState((now) => ({ ...now, partError: error }));
				});
			} catch (error) {
				if (!stop.signal.aborted) setState({ phase: error.status === 404 ? 'missing' : 'failed', error });
			}
		})();
		return () => {
			stop.abort();
			clock?.stop();
		};
	}, [year, round, attempt]);

	const retry = useCallback(() => {
		setState({ phase: 'loading' });
		setAttempt((n) => n + 1);
	}, []);

	const { replay, phase } = state;
	const [, remember] = useLastRace();
	useEffect(() => {
		if (replay) remember({ year: replay.year, round: replay.round, name: replay.name });
	}, [replay, remember]);
	useEffect(() => {
		if (phase !== 'ready' || !isAuthenticated) return;
		logActivity(null, {
			activity_type: 'Simulation',
			title: `Race replay: ${replay.name}`,
			subtitle: `${replay.year}, round ${replay.round}`,
			image_url: null,
			color_hex: replay.drivers[replay.grid[0]]?.color,
			reference_url: `/races/${replay.year}/${replay.round}/replay`,
		}).catch(() => {}); // the list of recent races is not worth an error message
	}, [phase, isAuthenticated, replay]);

	/** Follows this car; pressed again, or without a car, nobody. */
	const choose = useCallback((car) => {
		setChosen((now) => {
			if (!car || now[0] === car) return [];
			return now.includes(car) ? [car, ...now.filter((other) => other !== car)] : [car, ...now.slice(1)];
		});
	}, []);
	/** Adds a car to the charts, or takes it away. */
	const compare = useCallback((car) => {
		setChosen((now) => (now.includes(car) ? now.filter((other) => other !== car) : [...now, car].slice(-MAX_CHOSEN)));
	}, []);

	const save = useCallback(async () => {
		if (!isAuthenticated) {
			toast('Sign in to keep a list of saved races.', { id: 'save-race' });
			return;
		}
		setSaved((now) => !now);
		try {
			const answer = await toggleTrackFavorite(year, round);
			setSaved(Boolean(answer.is_favorite));
		} catch (error) {
			setSaved((now) => !now);
			toast.error(error.message, { id: 'save-race' });
		}
	}, [isAuthenticated, year, round]);

	const value = useMemo(
		() => ({ year, round, row, ...state, retry, chosen, choose, compare, setChosen, car: chosen.find((one) => state.race?.cars.includes(one)) ?? null, picked, setPicked, saved, save, showResults, setShowResults }),
		[year, round, row, state, retry, chosen, choose, compare, picked, saved, save, showResults, setShowResults]
	);
	return <RaceContext value={value}>{children}</RaceContext>;
}

export const useRace = () => use(RaceContext);

const quiet = { subscribe: () => () => {}, state: { second: 0, playing: false, speed: 1, waiting: false, started: false, seeks: 0 } };

/** One fact about the clock: useClock((now) => now.second). Draws again only when it changes. */
export function useClock(select) {
	const { clock = quiet } = useRace();
	return useSyncExternalStore(clock.subscribe, () => select(clock.state), () => select(quiet.state));
}
export const useSecond = () => useClock((now) => now.second);

/** Prepares a race nobody has watched yet: a few minutes of work, for signed-in people. */
export function usePrepare() {
	const { year, round, retry } = useRace();
	const [state, setState] = useState({ busy: false });
	useEffect(() => {
		if (!state.busy) return undefined;
		const timer = setInterval(async () => {
			try {
				const now = await getGenerationStatus(year, round);
				if (now.status === 'ready') retry();
				else if (now.status === 'error') setState({ busy: false, error: new Error(now.message || 'This race could not be prepared.') });
				else setState((before) => ({ ...before, message: now.message }));
			} catch {
				// The next question may be answered again.
			}
		}, ASK_EVERY_MS);
		return () => clearInterval(timer);
	}, [state.busy, year, round, retry]);
	return {
		...state,
		async start() {
			setState({ busy: true });
			try {
				await triggerGeneration(year, round);
			} catch (error) {
				setState({ busy: false, error });
			}
		},
	};
}

let metadata = null;
/** Facts about the overtake model, asked for once. */
export const overtakeModel = () => (metadata ??= getOvertakeModelMetadata().catch((error) => {
	metadata = null;
	throw error;
}));
