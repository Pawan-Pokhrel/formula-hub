'use client';

import api from '@/lib/api/api';
import { toggleTrackFavorite } from '@/lib/api/trackApi';
import { logActivity } from '@/lib/api/historyApi';
import { createClock } from '@/lib/race/clock';
import { loadRace } from '@/lib/race/load';
import { canWatch } from '@/lib/races/find';
import toast from '@/lib/toast';
import { useLastRace } from '@/lib/useLastRace';
import { useStored } from '@/lib/useStored';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname } from 'next/navigation';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

const RaceContext = createContext(null);
const RESULTS_KEY = 'fh-results';
const MAX_CHOSEN = 4;
const ADDRESS_MS = 400;
/** The end of the address, and how the list of what you opened names it. */
const VIEWS = { replay: 'Simulation', laps: 'Laps', strategy: 'Strategy', forecast: 'Prediction' };

/** What an address asks for: ?t=5026 or ?lap=60, and ?drivers=HAM,VER. */
function fromAddress(search) {
	const query = new URLSearchParams(search);
	return {
		second: Math.max(0, Number(query.get('t')) || 0),
		lap: Number(query.get('lap')) || 0,
		cars: (query.get('drivers') ?? query.get('car') ?? '').toUpperCase().split(',').filter(Boolean),
	};
}
/** A lap starts when the leader starts it, or the first car asked for. */
const startOf = (race, { second, lap: asked, cars }) => {
	const lap = Math.min(asked, race.totalLaps);
	if (second || lap <= 1) return second;
	const own = race.lapEnd(cars[0], lap - 1);
	return Math.ceil(Number.isFinite(own) ? own : (race.lapStarts[lap - 1] ?? 0));
};
const carsOf = (race, { cars }) => cars.filter((car) => race.cars.includes(car)).slice(0, MAX_CHOSEN);

/**
 * Keeps this second and these cars in the address while the race stands still, so what you see
 * can be sent to somebody, and remembers the second for "Continue". Laps has no second, only cars.
 */
function useAddress({ replay, clock, chosen, remember }) {
	const path = usePathname();
	const cars = chosen.join(',');
	useEffect(() => {
		if (!clock) return undefined;
		let timer;
		const note = () => remember({ year: replay.year, round: replay.round, name: replay.name, second: clock.time < replay.end ? Math.floor(clock.time) : 0, lap: replay.lapAt(clock.time) });
		const write = () => {
			const second = Math.floor(clock.time);
			note();
			const query = new URLSearchParams(location.search);
			for (const key of ['lap', 'car', 'director', 't', 'drivers']) query.delete(key);
			if (second > 0 && !path.endsWith('/laps')) query.set('t', second);
			if (cars) query.set('drivers', cars);
			const text = query.toString().replaceAll('%2C', ',');
			// With the state Next keeps there, it leaves the address to us. Told of a change, it would
			// drop a page that is just being opened, and the press on that link would do nothing.
			history.replaceState(history.state, '', text ? `?${text}` : location.pathname);
		};
		let { seeks, playing } = clock.state;
		const later = () => {
			clearTimeout(timer);
			timer = setTimeout(write, ADDRESS_MS);
		};
		const stop = clock.subscribe(() => {
			const now = clock.state;
			if (now.seeks !== seeks || (playing && !now.playing)) later();
			({ seeks, playing } = now);
		});
		if (cars || clock.time > 0 || location.search.includes('drivers=')) later();
		addEventListener('pagehide', note);
		return () => {
			stop();
			clearTimeout(timer);
			removeEventListener('pagehide', note);
			if (clock.time > 0) note();
		};
	}, [replay, clock, path, cars, remember]);
}

/**
 * A link to a moment of the race that is already open, such as one in the Races menu, and Back
 * from it: the page stays, so the clock and the cars have to follow the address.
 */
function useLinks({ replay, clock, setChosen }) {
	const path = usePathname();
	useEffect(() => {
		if (!clock) return undefined;
		const follow = (search) => {
			const wanted = fromAddress(search);
			clock.seek(startOf(replay, wanted));
			setChosen(carsOf(replay, wanted));
		};
		const onClick = (event) => {
			if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			const link = event.target.closest?.('a[href]');
			const here = link?.origin === location.origin && link.pathname.startsWith(`/races/${replay.year}/${replay.round}/`);
			if (here && link.search && !link.target) follow(link.search);
		};
		// Between the four pages Back only changes the page.
		const onBack = () => location.pathname === path && follow(location.search);
		document.addEventListener('click', onClick);
		addEventListener('popstate', onBack);
		return () => {
			document.removeEventListener('click', onClick);
			removeEventListener('popstate', onBack);
		};
	}, [replay, clock, path, setChosen]);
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

	// The list already says that there is nothing to load. Once it is prepared, `attempt` has grown.
	const nothing = Boolean(row) && !canWatch(row) && row.state !== 'preparing' && attempt === 0;
	useEffect(() => {
		const stop = new AbortController();
		let clock;
		const wanted = fromAddress(location.search);
		(async () => {
			if (nothing) return setState({ phase: 'missing' });
			try {
				const { race, rest, want } = await loadRace(year, round, {
					signal: stop.signal,
					fresh: attempt > 0,
					start: (race) => startOf(race, wanted),
					// More of the race is known: a new object, so everything that asked it asks again.
					onPart: () => {
						setState((now) => (now.race ? { ...now, race: { ...now.race } } : now));
						clock?.arrived();
					},
				});
				clock = createClock({ end: race.end, isLoaded: race.isLoaded });
				const start = startOf(race, wanted);
				if (start) clock.seek(start);
				let seeks = -1;
				clock.subscribe(() => {
					if (clock.state.seeks === seeks) return;
					seeks = clock.state.seeks;
					want(clock.time);
				});
				want(clock.time);
				setChosen(carsOf(race, wanted));
				setState({ phase: 'ready', race, replay: race, clock });
				rest.catch((error) => {
					// Left the page, or the race was packed again meanwhile: get the new one, once.
					if (stop.signal.aborted) return;
					if (attempt === 0) setAttempt(1);
					else setState({ phase: 'failed', error });
				});
			} catch (error) {
				if (!stop.signal.aborted) setState({ phase: error.status === 404 ? 'missing' : 'failed', error });
			}
		})();
		return () => {
			stop.abort();
			clock?.stop();
		};
	}, [year, round, attempt, nothing]);

	const retry = useCallback(() => {
		setState({ phase: 'loading' });
		setAttempt((n) => n + 1);
	}, []);

	const { replay, phase, clock } = state;
	const path = usePathname();
	const [, remember] = useLastRace();
	useEffect(() => {
		if (replay) remember((was) => ({ year: replay.year, round: replay.round, name: replay.name, ...(was.year === replay.year && was.round === replay.round ? { second: was.second, lap: was.lap } : { second: 0 }) }));
	}, [replay, remember]);
	useAddress({ replay, clock, chosen, remember });
	useLinks({ replay, clock, setChosen });
	useEffect(() => {
		const view = VIEWS[path.split('/').at(-1)];
		if (phase !== 'ready' || !isAuthenticated || !view) return;
		logActivity(null, {
			activity_type: view,
			title: replay.name,
			subtitle: `${replay.year}, round ${replay.round}`,
			image_url: null,
			color_hex: replay.drivers[replay.grid[0]]?.color,
			reference_url: path,
		}).catch(() => {}); // the list of recent races is not worth an error message
	}, [phase, isAuthenticated, replay, path]);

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

	// The page is the same for everybody; whether this person saved the race is asked apart.
	const touched = useRef(false);
	useEffect(() => {
		if (!isAuthenticated) return undefined;
		const stop = new AbortController();
		api.get(`/races/${year}`, { signal: stop.signal }).then(
			({ data }) => !touched.current && setSaved(Boolean(data.data.find((one) => one.round === round)?.saved)),
			() => {} // the star stays empty; pressing it still tells the truth
		);
		return () => stop.abort();
	}, [isAuthenticated, year, round]);

	const save = useCallback(async () => {
		if (!isAuthenticated) {
			toast('Sign in to keep a list of saved races.', { id: 'save-race' });
			return;
		}
		touched.current = true;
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

const quiet = { subscribe: () => () => {}, state: { second: 0, playing: false, speed: 1, waiting: false, started: false, seeks: 0, directed: false } };

/** One fact about the clock: useClock((now) => now.second). Draws again only when it changes. */
export function useClock(select) {
	const { clock = quiet } = useRace();
	return useSyncExternalStore(clock.subscribe, () => select(clock.state), () => select(quiet.state));
}
export const useSecond = () => useClock((now) => now.second);
