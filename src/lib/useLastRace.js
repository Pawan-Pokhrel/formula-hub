'use client';

import { RACE_VIEWS, raceHref } from './nav';
import { useStored } from './useStored';

/** What the four race links open until you have watched something: the race everyone asks about. */
const FIRST = { year: 2021, round: 22, name: 'Abu Dhabi Grand Prix' };

/** The race you had open last on this device: [race, set]. */
export const useLastRace = () => useStored('fh-race', FIRST);

/** What an entry in somebody's activity was. */
export const ACTIVITY = { Comparison: 'Comparison', Prediction: 'Forecast', Simulation: 'Replay', Laps: 'Laps', Strategy: 'Strategy' };

/** Replay, Laps, Strategy and Forecast of that race, as links. */
export function useRaceLinks() {
	const [race] = useLastRace();
	return { race, links: RACE_VIEWS.map((view) => ({ ...view, href: raceHref(race.year, race.round, view.id) })) };
}
