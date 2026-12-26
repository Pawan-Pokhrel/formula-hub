/**
 * One race, ready to be asked "what was true at this second?". Built from the packed header;
 * the second-by-second columns arrive in parts. Nothing here knows about React or the page.
 */
import { getDriverName } from '../drivers.js';
import { getTeam, getTeamColor, getTeamName } from '../teams.js';
import { compact, surnameOf } from './names.js';
import { currentLap } from './lapCount.js';
import { FLAG_ORDER, flagType } from './flags.js';
import { decodePart, emptyColumns, partOf, partRange } from './decode.js';

const TYRES = { S: 'SOFT', M: 'MEDIUM', H: 'HARD', I: 'INTERMEDIATE', W: 'WET' };
const IN_LAP = 1;
const OUT_LAP = 2;
const ESTIMATED = 4;
const BOARDS_KEPT = 240;
const ODDS_LAPS_BACK = 4;
/** Seconds after the winner that we wait for the last car to finish. */
const LAST_LAP_TAIL = 8;
const LONGEST_STOP = 600;
/** The last car is in the pit lane this long after a red flag at the latest. */
const WAY_IN = 300;

export function createRace(header) {
	const { cars, seconds, lapStarts, info } = header;
	const year = info.year;
	const totalLaps = info.total_laps;
	const columns = emptyColumns(header);
	const index = new Map(cars.map((car, i) => [car, i]));
	const loaded = new Set();

	const drivers = Object.fromEntries(
		Object.entries(header.drivers).map(([code, driver]) => {
			const name = getDriverName(driver.full_name);
			return [
				code,
				{
					code,
					name,
					surname: surnameOf(name, code),
					number: driver.number,
					team: getTeamName(driver.team, year),
					teamId: getTeam(driver.team, year)?.id ?? driver.team,
					color: getTeamColor(driver.team, year, driver.color),
					grid: driver.grid_position || null,
					finish: driver.finish_position || null,
					status: driver.status,
					lapsDone: driver.laps_completed,
				},
			];
		})
	);

	const stoppedForGood = ({ status, retired_at_sec: at }) =>
		status === 'DNF' || status === 'DNS' || (status === 'DSQ' && at !== null && at !== undefined);

	// Rounded up: the last car often crosses the line in the last, half second.
	const lastSecond = Math.min(Math.ceil(info.duration_sec) || seconds - 1, seconds - 1);
	const retired = new Map();
	const finished = new Map();
	const winnerHome = lapStarts[totalLaps];
	const source = String(info.position_source ?? '');
	// Nothing was timed: the cars go from their starting to their finishing place.
	const resultOnly = source === 'simulated_result_fallback';
	for (const car of cars) {
		const driver = header.drivers[car];
		if (stoppedForGood(driver)) {
			const at = driver.retired_at_sec ?? (driver.laps_completed > 0 ? (lapStarts[driver.laps_completed] ?? driver.laps_completed * 90) : null);
			// A crash on the last lap can be timed at the very end; show it by the last second.
			if (at !== null) retired.set(car, Math.min(Math.floor(at), lastSecond - 1));
		} else if (winnerHome !== undefined) {
			const home = header.laps[car]?.end.at(-1) ?? winnerHome;
			finished.set(car, Math.min(Math.ceil(Math.max(winnerHome, home)), lastSecond));
		}
	}
	const end = Math.min(lastSecond, Math.max(LAST_LAP_TAIL, ...[...finished.values()].map((at) => at + LAST_LAP_TAIL), ...[...retired.values()].map((at) => at + 1)));
	/** What the replay gets to. A flag long after the last car is home is no part of it. */
	const events = header.events.filter((event) => event.t < end + 1).map((event) => (event.t > end ? { ...event, t: end } : event));

	const cell = (name, car, second) => {
		const value = columns[name][index.get(car) * seconds + second];
		return value === -1 || value === undefined ? null : value;
	};
	const isLoaded = (second) => loaded.has(partOf(header, Math.min(Math.max(second, 0), seconds - 1)));

	const grid = [...cars].sort((a, b) => (drivers[a].grid ?? 99) - (drivers[b].grid ?? 99));

	/** While the race is stopped, and until the cars race again after it, the order stands. */
	const reds = header.flags
		.filter((flag) => flag.type === 'Red')
		.map((flag) => ({ from: flag.start_sec, over: flag.end_sec ?? Infinity, to: flag.racing_sec ?? lapStarts.find((t) => t > (flag.end_sec ?? Infinity)) ?? flag.end_sec ?? Infinity }));
	// Nobody may pass on the way in, so the order is the one in which they reach the pits.
	for (const red of reds) {
		const home = cars.map((car) => header.laps[car]?.end.find((end) => end > red.from)).filter((end) => end < Math.min(red.over, red.from + WAY_IN));
		red.at = Math.floor(Math.max(red.from, ...home));
	}
	const heldAt = (at) => {
		const red = reds.find(({ from, to }) => at > from && at < to);
		return red && isLoaded(red.at) ? Math.max(1, red.at) : at;
	};

	const boards = new Map();
	function board(second) {
		const at = Math.max(0, Math.min(Math.floor(second), seconds - 1));
		if (boards.has(at)) return boards.get(at);
		if (!isLoaded(at)) return null;
		const held = heldAt(at);
		const rows = (at === 0 ? grid : cars).map((car) => {
			const active = !(retired.has(car) && at > retired.get(car));
			const status = header.drivers[car].status;
			const gapAhead = at && !resultOnly ? cell('gapAhead', car, held) : null;
			const gapLeader = at && !resultOnly ? cell('gapLeader', car, held) : null;
			const covered = at ? cell('laps', car, at) : 0;
			return {
				id: car,
				abbr: car,
				place: at ? (cell('pos', car, held) ?? drivers[car].grid ?? 99) : (drivers[car].grid ?? 99),
				grid: grid.indexOf(car) + 1,
				gapAhead: gapAhead === null ? null : gapAhead / 1000,
				gapLeader: gapLeader === null ? null : gapLeader / 1000,
				progressLaps: covered === null ? null : covered / 10_000,
				active,
				finished: active && at >= (finished.get(car) ?? Infinity),
				status: active ? '' : status,
			};
		});
		rows.sort((a, b) =>
			a.active !== b.active ? Number(b.active) - Number(a.active)
			: a.active ? a.place - b.place
			: (drivers[a.id].finish ?? 99) - (drivers[b.id].finish ?? 99)
		);
		rows.forEach((row, i) => {
			row.position = i + 1;
			row.gained = at ? row.grid - row.position : 0;
		});
		if (boards.size >= BOARDS_KEPT) boards.delete(boards.keys().next().value);
		boards.set(at, rows);
		return rows;
	}

	const lapAt = (second) => currentLap(lapStarts, second);
	/** The lap this car is on: a lapped car is behind the leader. */
	const lapOf = (row, second) =>
		resultOnly || row?.progressLaps === null || row?.progressLaps === undefined ? lapAt(second) : Math.min(Math.floor(row.progressLaps) + 1, lapAt(second));

	const mark = (car, lap, bit) => Boolean(Number(header.laps[car]?.marks[lap - 1] ?? 0) & bit);
	const laps = (car) => {
		const own = header.laps[car];
		if (!own) return [];
		return own.time.map((time, i) => ({
			lap: i + 1,
			time,
			end: own.end[i],
			position: own.pos[i],
			compound: TYRES[own.tyre[i]] ?? null,
			age: own.age[i],
			stint: own.stint[i],
			inLap: mark(car, i + 1, IN_LAP),
			outLap: mark(car, i + 1, OUT_LAP),
			estimated: mark(car, i + 1, ESTIMATED),
		}));
	};
	const lapRows = new Map();
	const lapsOf = (car) => {
		if (!lapRows.has(car)) lapRows.set(car, laps(car));
		return lapRows.get(car);
	};

	/** { compound, age } fitted on this lap. A lap without a letter keeps the tyre before it. */
	function tyreOn(car, lap) {
		const own = header.laps[car];
		for (let at = Math.min(lap, own?.tyre.length ?? 0); at >= Math.max(1, lap - 3); at--) {
			const compound = TYRES[own.tyre[at - 1]];
			if (compound) return { compound, age: own.age[at - 1] === null ? null : own.age[at - 1] + lap - at };
		}
		return null;
	}

	const stops = header.stops.map((stop) => ({
		car: stop.abbr,
		lap: stop.lap,
		from: stop.time_sec,
		to: stop.time_sec + (stop.duration_sec > 0 ? stop.duration_sec : 25),
		// Waiting out a red flag in the pit lane is no pit stop time.
		seconds: stop.duration_sec > 0 && stop.duration_sec <= LONGEST_STOP ? stop.duration_sec : null,
	}));
	const inPit = (car, second) => stops.some((stop) => stop.car === car && second >= stop.from && second <= stop.to);
	const pitLaps = Object.fromEntries(
		cars.map((car) => [car, new Set(lapsOf(car).filter((lap) => lap.inLap || lap.outLap).map((lap) => lap.lap))])
	);

	const flags = header.flags
		.map((flag) => ({ ...flag, type: flagType(flag), from: flag.start_sec, to: flag.end_sec ?? end }))
		.filter((flag) => flag.type);
	const flagsAt = (second) =>
		flags
			.filter((flag) => second >= flag.from && second < flag.to)
			.sort((a, b) => FLAG_ORDER.indexOf(a.type) - FLAG_ORDER.indexOf(b.type));

	const weatherAt = (second) => {
		const row = header.weather.findLast(([at]) => at <= second) ?? header.weather[0];
		return row ? { air: row[1], track: row[2], humidity: row[3], wind: row[4], rain: Boolean(row[5]) } : null;
	};

	const lapEnd = (car, lap) => header.laps[car]?.end[lap - 1] ?? Infinity;
	/** The chance that `attacker` passes `target`, from the last lap both had finished. */
	function odds(attacker, target, second) {
		if (!header.odds) return null;
		const now = lapAt(second);
		// Cars far behind the leader are a lap or more short of the lap he is on.
		for (let lap = now; lap > now - ODDS_LAPS_BACK && lap > 0; lap--) {
			const chance = header.odds.laps[lap]?.[`${attacker}>${target}`];
			if (chance === undefined || Math.max(lapEnd(attacker, lap), lapEnd(target, lap)) > second) continue;
			return chance === null ? null : { chance, lap };
		}
		return null;
	}

	/** Every lap that was the fastest so far when it ended, in order. */
	const records = [];
	for (const lap of cars
		.flatMap((car) => lapsOf(car).map((row) => ({ ...row, car })))
		.filter((row) => row.time !== null && row.end !== null && !row.estimated)
		.sort((a, b) => a.end - b.end)) {
		if (!records.length || lap.time < records.at(-1).time) records.push({ car: lap.car, lap: lap.lap, time: lap.time, end: lap.end });
	}
	/** The fastest lap anyone had finished by then. */
	const fastest = (second) => records.findLast((lap) => lap.end <= second) ?? null;

	return {
		header,
		year,
		round: info.round,
		name: info.event,
		info,
		/** Nobody gave us the cars' positions: worked out from the lap times, or from the result alone. */
		estimated: source.startsWith('simulated'),
		resultOnly,
		flagsKnown: info.flags_known !== false && !resultOnly,
		totalLaps,
		lapStarts,
		end,
		seconds,
		cars,
		grid,
		drivers,
		columns,
		index,
		track: header.track,
		events,
		moments: events.filter((event) => event.m),
		incidents: header.incidents.map((incident) => ({ ...incident, until: incident.end ?? Infinity })),
		stops,
		flags,
		drs: header.drs,
		oddsHorizon: header.odds?.horizon ?? 3,
		hasOdds: Boolean(header.odds),
		finished,
		retired,
		pitLaps,
		add(part, buffer) {
			decodePart(header, part, buffer, columns);
			loaded.add(part);
			boards.clear();
		},
		isLoaded,
		loadedRanges: () => [...loaded].sort((a, b) => a - b).map((part) => partRange(header, part)),
		board,
		lapAt,
		lapOf,
		lapsOf,
		lapEnd,
		tyreOn,
		inPit,
		flagsAt,
		weatherAt,
		odds,
		fastest,
		/** How many events are known by then. A plain number, so lists redraw only when it grows. */
		eventsBy: (second) => countUntil(events, second),
		short: (car) => compact(drivers[car]?.surname ?? car),
	};
}

function countUntil(events, second) {
	let [low, high] = [0, events.length];
	while (low < high) {
		const middle = (low + high) >> 1;
		if (events[middle].t <= second) low = middle + 1;
		else high = middle;
	}
	return low;
}

/** Where a car was between two seconds, on a smooth curve through the four around it. */
export function placeAt(race, car, time, out) {
	const { x, y } = race.columns;
	const from = race.index.get(car) * race.seconds;
	const last = race.seconds - 1;
	const i = Math.max(0, Math.min(Math.floor(time), last));
	const j = Math.min(i + 1, last);
	const x1 = x[from + i];
	const y1 = y[from + i];
	if (x1 === -1) return false;
	let x2 = x[from + j];
	let y2 = y[from + j];
	if (x2 === -1) {
		x2 = x1;
		y2 = y1;
	}
	const before = from + Math.max(0, i - 1);
	const after = from + Math.min(j + 1, last);
	const x0 = x[before] === -1 ? x1 : x[before];
	const y0 = y[before] === -1 ? y1 : y[before];
	const x3 = x[after] === -1 ? x2 : x[after];
	const y3 = y[after] === -1 ? y2 : y[after];
	const t = Math.min(1, Math.max(0, time - i));
	const curve = (a, b, c, d) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
	out.x = curve(x0, x1, x2, x3) / 10_000;
	out.y = curve(y0, y1, y2, y3) / 10_000;
	return true;
}
