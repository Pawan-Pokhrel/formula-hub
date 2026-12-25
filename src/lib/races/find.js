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
