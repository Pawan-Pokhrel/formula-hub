/** What happened, in words. One sentence each, true at the moment it shows. */
import { lapTime, ordinal } from './names.js';

const FLAG_WORDS = { SC: 'Safety car', VSC: 'Virtual safety car', Red: 'Red flag', DoubleYellow: 'Double yellow flag', Yellow: 'Yellow flag' };
const TYRE_WORDS = { S: 'softs', M: 'mediums', H: 'hards', I: 'intermediates', W: 'wets' };

/** What the replay of this race rests on when it is less than measured positions and flags, or null. */
export function sourceNote(race) {
	if (race.resultOnly) return 'Estimated: only the result is public. The cars go from their starting place to their finishing place. Gaps, passes and stops are not known.';
	const flags = 'Safety cars and yellow flags are not known.';
	if (race.estimated) return `Estimated: order and gaps come from the lap times. Where a car is between two timing lines is worked out. ${flags}`;
	return race.flagsKnown ? null : `${flags} The source had none for this race.`;
}

/** For the filters above the feed. */
export const FEED_KINDS = [
	{ value: 'all', label: 'All' },
	{ value: 'key', label: 'Key' },
	{ value: 'pass', label: 'Passes' },
	{ value: 'pit', label: 'Stops' },
	{ value: 'flag', label: 'Flags' },
	{ value: 'out', label: 'Out' },
];

export const inFeed = (event, filter) =>
	filter === 'all' ? event.kind !== 'pass' || event.pos <= 10 || Boolean(event.m)
	: filter === 'key' ? Boolean(event.m)
	: filter === 'pass' ? event.kind === 'pass' || event.kind === 'lead'
	: filter === 'out' ? event.kind === 'out' || event.kind === 'stop'
	: event.kind === filter;

const isTyre = (name) => String(name)[0].toUpperCase() in TYRE_WORDS;

export function tyreWord(letter) {
	const words = TYRE_WORDS[String(letter ?? '').slice(0, 1).toUpperCase()];
	return words ?? 'new tyres';
}

/** A pit stop or a car standing on track that isn't over yet, so nobody knows how long it takes. */
export const goingOn = (event, second) => (event.kind === 'pit' || event.kind === 'stop') && Boolean(event.sec) && second < event.t + event.sec;

/** { title, detail } for one event. */
export function describe(event, race) {
	const name = (car) => race.drivers[car]?.surname ?? car;
	switch (event.kind) {
		case 'start':
			return { title: 'Lights out', detail: `${name(race.grid[0])} starts first` };
		case 'pass':
			return event.pos === 1 ?
					{ title: `${name(event.car)} takes the lead`, detail: `Past ${name(event.other)} on track` }
				:	{ title: `${name(event.car)} passes ${name(event.other)}`, detail: `Now ${ordinal(event.pos)}` };
		case 'lead':
			return {
				title: `${name(event.car)} leads`,
				detail: race.stops.some((stop) => stop.car === event.other && Math.abs(stop.from - event.t) < 60) ?
					`${name(event.other)} pits from the lead`
				:	`${name(event.other)} loses the lead`,
			};
		case 'pit': {
			const change = event.to ? `${event.from && event.from !== event.to && isTyre(event.from) ? `${tyreWord(event.from)} to ` : ''}${tyreWord(event.to)}` : '';
			const time = event.red ? 'the race is stopped' : event.long ? 'a long stay in the garage' : event.sec ? `${event.sec.toFixed(1)} s in the pit lane` : '';
			return { title: `${name(event.car)} pits`, detail: [capital(change), time].filter(Boolean).join(', ') };
		}
		case 'flag':
			return { title: FLAG_WORDS[event.flag] ?? event.flag, detail: event.flag === 'Red' ? 'The race is stopped' : 'No overtaking' };
		case 'stop':
			return { title: `${name(event.car)} stops on track`, detail: event.sec ? `Still for ${Math.round(event.sec)} s, then drives on` : 'Then drives on' };
		case 'out':
			return {
				title: `${name(event.car)} is out`,
				detail: [event.pits ? 'Retires in the pits' : race.estimated ? 'Retires' : 'Stops on track', event.reason].filter(Boolean).join(': '),
			};
		case 'fastest':
			return { title: `Fastest lap, ${name(event.car)}`, detail: lapTime(event.time) };
		case 'finish':
			if (event.m) return { title: `${name(event.car)} wins`, detail: race.name };
			return { title: `${name(event.car)} finishes`, detail: homeAs(event, race) };
		default:
			return { title: event.kind, detail: '' };
	}
}

/** Cars a lap down cross the line early, so the place comes from the order, not the moment. */
function homeAs(event, race) {
	const row = race.board(race.end)?.find((one) => one.id === event.car);
	return row ? `${ordinal(row.position)} at the line` : '';
}
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
export const flagWords = (type) => FLAG_WORDS[type] ?? type;
