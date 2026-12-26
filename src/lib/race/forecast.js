/**
 * What the lap-time model says at one second of a race, and how it has done so far. Only laps
 * that are over count, so the page never knows more than the pit wall did.
 */
const NEUTRAL = ['SC', 'VSC', 'Red'];

/** Slower than this much of a usual lap: something held the whole race up. */
const SLOW_LAP = 1.15;

/** Laps a safety car, a virtual one or a red flag touched. */
export function neutralLaps(race) {
	const laps = new Set();
	for (const flag of race.flags) {
		if (!NEUTRAL.includes(flag.type)) continue;
		for (let lap = race.lapAt(flag.from); lap <= race.lapAt(flag.to); lap++) laps.add(lap);
	}
	if (race.flagsKnown === false) {
		const took = race.lapStarts.slice(1).map((end, i) => end - race.lapStarts[i]);
		const usual = took.toSorted((a, b) => a - b)[took.length >> 1];
		took.forEach((time, i) => time > usual * SLOW_LAP && laps.add(i + 1));
	}
	return laps;
}

const calm = (lap, neutral) => Boolean(lap?.time) && !lap.inLap && !lap.outLap && !lap.estimated && !neutral.has(lap.lap);
/** A normal racing lap that follows another one: the only kind the model is meant for. */
export const isNormal = (laps, n, neutral) => n > 2 && calm(laps[n - 1], neutral) && calm(laps[n - 2], neutral);

/**
 * After a safety car lap the model can answer with a lap nobody could drive. One that is more
 * than a second quicker than the best lap so far is not shown.
 */
const believable = (race, guess, second) => guess !== null && guess !== undefined && guess > (race.fastest(second)?.time ?? 0) - 1;

/** The lap being driven: what the model says, the simple guess, and what both are based on. */
export function nextLap(race, car, forecast, second) {
	const laps = race.lapsOf(car);
	const done = laps.filter((lap) => lap.end !== null && lap.end <= second);
	const last = done.at(-1);
	const next = (last?.lap ?? 0) + 1;
	// A lapped car is home before it has done every lap, and a retired one drives no other.
	const out = second > (race.retired.get(car) ?? Infinity);
	const over = out || second >= (race.finished.get(car) ?? Infinity) || next > race.totalLaps;
	if (!last || over) return { lap: Math.min(next, race.totalLaps), over, out, guess: null, last, recent: done.slice(-5) };
	const guess = forecast.laps[car]?.[next] ?? null;
	const fits = believable(race, guess, second);
	return { lap: next, over: false, guess: fits ? guess : null, odd: guess !== null && !fits, last, recent: done.slice(-5) };
}

/** Average miss of the model and of "same as last lap", over the normal laps so far. */
export function scoreSoFar(race, car, forecast, second, neutral) {
	const laps = race.lapsOf(car);
	const found = { laps: 0, model: 0, simple: 0, closer: 0, list: [] };
	for (const lap of laps) {
		if (lap.end === null || lap.end > second) break;
		const guess = forecast.laps[car]?.[lap.lap];
		if (!believable(race, guess, second) || !lap.time) continue;
		const simple = Math.abs(laps[lap.lap - 2].time - lap.time);
		const model = Math.abs(guess - lap.time);
		const normal = isNormal(laps, lap.lap, neutral);
		found.list.push({ lap: lap.lap, guess, time: lap.time, model, simple, normal });
		if (!normal) continue;
		found.laps += 1;
		found.model += model;
		found.simple += simple;
		found.closer += model < simple;
	}
	return { ...found, model: found.laps ? found.model / found.laps : null, simple: found.laps ? found.simple / found.laps : null };
}

/** Why this forecast deserves less trust than usual, or null. */
export function doubt(race, next, second) {
	const flag = race.flagsAt(second).find((one) => NEUTRAL.includes(one.type));
	if (flag) return { SC: 'The safety car is out, so this lap won’t be a normal one.', VSC: 'The virtual safety car is out, so this lap won’t be a normal one.', Red: 'The race is stopped.' }[flag.type];
	if (next.last?.outLap || next.last?.inLap) return 'The last lap went through the pits, which makes the next one harder to call.';
	return null;
}
