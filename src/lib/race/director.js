/**
 * The Director: which seconds of a race to show at real speed, and how fast to pass the rest,
 * so that any race takes about four minutes.
 */
export const TARGET_SEC = 240;
/** Real speed never takes more than this, so there is always time left to cross the race. */
const SHOTS_SEC = 165;
const [SLOWEST, FASTEST] = [10, 400];
/** Speed rises by this for each second of race away from a shot: it brakes into a moment. */
const BRAKING = 4;
/** Nothing moves under a red flag. */
const STOPPED = 8;

/** Seconds before and after what happened. */
const FRAME = {
	start: [0, 24],
	pass: [9, 4],
	lead: [5, 5],
	out: [5, 6],
	stop: [5, 5],
	flag: [2, 6],
	fastest: [6, 3],
	finish: [14, 7],
};
/** Moments this close are one take: the last pass and the flag belong together. */
const JOIN_SEC = 13;

function frame(event, end) {
	const [before, after] = FRAME[event.kind] ?? [6, 4];
	return { from: Math.max(0, event.t - before), to: Math.min(end, event.t + after), events: [event] };
}

/** Shots in race order; two that nearly touch become one. */
function join(shots) {
	const joined = [];
	for (const shot of [...shots].sort((a, b) => a.from - b.from)) {
		const last = joined.at(-1);
		if (last && shot.from - last.to < JOIN_SEC) {
			last.to = Math.max(last.to, shot.to);
			last.events = [...last.events, ...shot.events].sort((a, b) => a.t - b.t);
		} else joined.push({ ...shot });
	}
	return joined;
}
const lengthOf = (shots) => shots.reduce((sum, shot) => sum + shot.to - shot.from, 0);

function chooseShots(race) {
	let chosen = [];
	for (const event of [...race.moments].sort((a, b) => b.m - a.m)) {
		const next = [...chosen, event];
		if (lengthOf(join(next.map((one) => frame(one, race.end)))) <= SHOTS_SEC) chosen = next;
	}
	return join(chosen.map((event) => frame(event, race.end)));
}

/** { shots, quiet, rate(second), shotAt(second), length } for one race. */
export function directRace(race) {
	const shots = chooseShots(race);
	const red = race.flags.filter((flag) => flag.type === 'Red');

	/** Seconds of race to the nearest shot: 0 inside one. */
	const away = (at) => {
		let near = Infinity;
		for (const { from, to } of shots) {
			if (at >= from && at < to) return 0;
			near = Math.min(near, at < from ? from - at : at - to);
		}
		return near;
	};
	const rateWith = (quiet) => (at) => {
		const top = red.some((flag) => at >= flag.from && at < flag.to) ? quiet * STOPPED : quiet;
		return Math.min(top, 1 + BRAKING * away(at));
	};
	const timeWith = (quiet) => {
		const rate = rateWith(quiet);
		let sum = 0;
		for (let at = 0.5; at < race.end; at++) sum += 1 / rate(at);
		return sum;
	};

	let [low, high] = [SLOWEST, FASTEST];
	for (let i = 0; i < 12; i++) {
		const middle = (low + high) / 2;
		if (timeWith(middle) > TARGET_SEC) low = middle;
		else high = middle;
	}
	return {
		shots,
		quiet: high,
		rate: rateWith(high),
		length: timeWith(high),
		/** Which shot is on: { index, on }. Between two, the one that comes next. */
		shotAt(second) {
			const index = shots.findIndex((shot) => second < shot.to);
			return index === -1 ? { index: shots.length - 1, on: false, over: true } : { index, on: second >= shots[index].from, over: false };
		},
		/** The shot before (-1) or after (1) this second. Between two, the next one is the one ahead. */
		step(second, way) {
			const { index, on, over } = this.shotAt(second);
			const to = way > 0 ? index + (on ? 1 : 0) : index - (over ? 0 : 1);
			return shots[Math.max(0, Math.min(shots.length - 1, to))];
		},
	};
}

/** Who to follow in this shot at this second: the car it happens to, or nobody. */
export function carsIn(shot, second) {
	const event = shot.events.findLast((one) => one.t - 9 <= second) ?? shot.events[0];
	return [event.car, event.other].filter(Boolean);
}

/** What the caption may say now: the event once it has happened, never before. */
export const happened = (shot, second) => shot.events.findLast((event) => event.t <= second) ?? null;
