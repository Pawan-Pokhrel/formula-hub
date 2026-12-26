/** Finding a race in a season: by name, circuit, place or country, and by what can be done with it. */
import { plain } from '../season.js';

/** What else people type for a country. */
const ALSO = {
	'United Kingdom': 'great britain british uk england',
	'United States': 'usa us america american',
	'United Arab Emirates': 'uae emirates',
	Netherlands: 'holland dutch',
	Brazil: 'brazilian brasil',
	Germany: 'german',
	Turkey: 'turkiye',
};

/** Every word has to match: "britain", "monza", "spa belgium", "sao paulo". */
export function searchRaces(races, query) {
	const words = plain(query).split(/\s+/).filter(Boolean);
	if (!words.length) return races;
	return races.filter((race) => {
		const { circuit_name, location, country } = race.circuit ?? {};
		const text = plain([race.race_name, circuit_name, location, country, ALSO[country]].join(' '));
		return words.every((word) => text.includes(word));
	});
}

/** Since autumn 2026 the timing source hands races of 2023 and later only to paid accounts. */
export const NO_POSITIONS = 'The source gives the lap times and positions of this race only to paid accounts, which this site doesn’t have. A simple replay can be made from the result: where each car started and finished. It says that it is an estimate.';
export const canPrepare = (race) => race.state === 'possible' || race.state === 'guess';
export const canWatch = (race) => race.state === 'ready' || race.state === 'estimated';

export const showRaces = (races, show) =>
	show === 'ready' ? races.filter(canWatch)
	: show === 'saved' ? races.filter((race) => race.saved)
	: races;

/** "+15.841 s" and "+1:02.475": a gap, never to be read as a lap time. The winner's is a time. */
export function resultTime({ position, time }) {
	if (!time) return '–';
	if (position === 1 || /[a-z]/i.test(time)) return time;
	const gap = time.startsWith('+') ? time : `+${time}`;
	return gap.includes(':') ? gap : `${gap} s`;
}

/** The answers of a person's own request laid over the list everybody gets. */
export function withMine(races, mine) {
	if (!mine) return races;
	const byRound = new Map(mine.map((race) => [race.round, race]));
	return races.map((race) => {
		const own = byRound.get(race.round);
		return own ? { ...race, state: own.state, saved: own.saved } : race;
	});
}
