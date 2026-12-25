/**
 * Battle detection for the race replay.
 *
 * A battle is a *train* of consecutive running cars, each within striking
 * distance of the car ahead (e.g. VER - RUS - HAD all inside a second is one
 * "battle for 1st", not two unrelated pairs). Links use hysteresis so a gap
 * hovering around the threshold does not make the graphic flicker:
 *   - a link forms when the interval drops to ENTER_GAP
 *   - an existing link only breaks once the interval exceeds EXIT_GAP
 *
 * Pure functions only; the Track page keeps the previous links and the
 * interval history between calls.
 */

import { carLap } from './laps.js';

export const ENTER_GAP = 1.0; // s
export const EXIT_GAP = 1.4; // s
export const INTENSE_GAP = 0.5; // s, "about to attack"
export const ATTACK_GAP = 1.0; // s, within which a car may use the season's overtaking aid
export const TREND_WINDOW_SEC = 75; // ~one lap of replay time for the trend
export const TREND_DEADBAND = 0.08; // s; smaller changes count as "holding"

// Only full-course neutralisations stop battles; a local yellow does not.
const NEUTRALISING_FLAGS = new Set(['SC', 'VSC', 'Red']);

export function isNeutralised(activeFlags) {
	return (activeFlags || []).some((flag) => NEUTRALISING_FLAGS.has(flag?.type));
}

function isRunning(entry) {
	if (!entry) return false;
	const status = String(entry.status || '').toUpperCase();
	return entry.active !== false && !entry.finished && !['DNF', 'DNS', 'DSQ'].includes(status);
}

export function linkKey(ahead, behind) {
	return `${ahead}>${behind}`;
}

/**
 * Laps on which a driver was in the pit lane (in-lap or out-lap), keyed by
 * driver: `{ HAM: Set([18, 19]) }`. Built once per session.
 */
export function buildPitLaneLaps(strategyDriverLaps) {
	const out = {};
	for (const [abbr, rows] of Object.entries(strategyDriverLaps || {})) {
		const laps = new Set();
		for (const row of rows || []) {
			if (row?.pit_in || row?.pit_out) laps.add(Number(row.lap));
		}
		out[abbr] = laps;
	}
	return out;
}

/** Compound per driver per lap: `{ HAM: { 4: 'MEDIUM', ... } }`. */
export function buildCompoundByLap(strategyDriverLaps) {
	const out = {};
	for (const [abbr, rows] of Object.entries(strategyDriverLaps || {})) {
		const byLap = {};
		for (const row of rows || []) {
			if (row?.compound) byLap[Number(row.lap)] = String(row.compound).toUpperCase();
		}
		out[abbr] = byLap;
	}
	return out;
}

export function compoundAt(compoundByLap, abbr, lap) {
	const byLap = compoundByLap?.[abbr];
	if (!byLap) return null;
	for (let l = lap; l >= Math.max(1, lap - 3); l--) {
		if (byLap[l]) return byLap[l];
	}
	return null;
}

/**
 * Find battle trains on the current board.
 *
 * @param {Array} board      race order, P1 first (entries with abbr, position,
 *                           gapAhead, progressLaps, active, status)
 * @param {object} ctx
 * @param {number} ctx.lap
 * @param {Set<string>} [ctx.previousLinks]  links active on the last call
 * @param {object} [ctx.pitLaneLaps]         from buildPitLaneLaps
 * @param {boolean} [ctx.neutralised]
 * @returns {{ trains: Array, links: Set<string> }}
 */
export function detectBattleTrains(
	board,
	{ lap, previousLinks = new Set(), pitLaneLaps = {}, neutralised = false } = {}
) {
	const links = new Set();
	if (!Array.isArray(board) || board.length < 2 || neutralised || lap < 1) {
		return { trains: [], links };
	}

	const inPitLane = (entry) => pitLaneLaps?.[entry.abbr]?.has(carLap(entry, lap)) ?? false;
	const trains = [];
	let current = null;

	for (let i = 1; i < board.length; i++) {
		const ahead = board[i - 1];
		const behind = board[i];
		const interval = Number(behind.gapAhead);
		const key = linkKey(ahead.abbr, behind.abbr);

		const sameLap =
			!Number.isFinite(Number(ahead.progressLaps)) ||
			!Number.isFinite(Number(behind.progressLaps)) ||
			Math.abs(Number(ahead.progressLaps) - Number(behind.progressLaps)) < 0.9;
		const threshold = previousLinks.has(key) ? EXIT_GAP : ENTER_GAP;
		const linked =
			isRunning(ahead) &&
			isRunning(behind) &&
			Number.isFinite(interval) &&
			interval >= 0 &&
			interval <= threshold &&
			sameLap &&
			!inPitLane(ahead) &&
			!inPitLane(behind);

		if (!linked) {
			current = null;
			continue;
		}

		links.add(key);
		if (!current) {
			current = {
				position: ahead.position,
				cars: [{ abbr: ahead.abbr, position: ahead.position, interval: null }],
			};
			trains.push(current);
		}
		current.cars.push({ abbr: behind.abbr, position: behind.position, interval });
	}

	for (const train of trains) {
		const intervals = train.cars.slice(1).map((car) => car.interval);
		train.key = train.cars.map((car) => car.abbr).join('-');
		train.drivers = train.cars.map((car) => car.abbr);
		train.closestGap = Math.min(...intervals);
		train.intensity = train.closestGap <= INTENSE_GAP ? 'intense' : 'tracking';
	}

	// The fight for the highest position is the headline, as on TV.
	trains.sort((a, b) => a.position - b.position);
	return { trains, links };
}

/**
 * The badge for a car `interval` seconds behind the one ahead, or null.
 *
 * "DRS" needs race control to have allowed it at that moment: `drsPeriods` holds those times
 * as [start, end] seconds. DRS ended with the 2025 season, and our data does not say when its
 * successor was used. So for 2026, and for a race without DRS times, the badge only says
 * that the car is in range.
 */
export function attackAid({ season, drsPeriods, timeSec, lap, interval, neutralised }) {
	const inRange = Number.isFinite(interval) && interval >= 0 && interval <= ATTACK_GAP;
	if (!inRange || neutralised || lap < 2) return null;

	const hadDrs = Number(season) <= 2025;
	if (hadDrs && Array.isArray(drsPeriods)) {
		const allowed = drsPeriods.some(([start, end]) => timeSec >= start && timeSec < end);
		return allowed ? { label: 'DRS', title: 'Close enough to use DRS' } : null;
	}
	return {
		label: 'In range',
		title:
			hadDrs ?
				'Within a second of the car ahead. We do not know when DRS was allowed in this race.'
			:	'Within a second of the car ahead, about the gap needed for Overtake Mode. Our data does not say if it was used.',
	};
}

/**
 * Record intervals for every adjacent pair; returns a new history object.
 * history: `{ 'VER>HAM': [[t, interval], ...] }`, trimmed to the window.
 */
export function recordIntervals(history, board, timeSec) {
	const next = {};
	if (!Array.isArray(board)) return next;
	for (let i = 1; i < board.length; i++) {
		const interval = Number(board[i].gapAhead);
		if (!Number.isFinite(interval)) continue;
		const key = linkKey(board[i - 1].abbr, board[i].abbr);
		const samples = (history?.[key] || []).filter(
			([t]) => t <= timeSec && t >= timeSec - TREND_WINDOW_SEC * 1.5
		);
		if (!samples.length || samples[samples.length - 1][0] !== timeSec) {
			samples.push([timeSec, interval]);
		}
		next[key] = samples;
	}
	return next;
}

/**
 * 'closing' | 'opening' | 'holding' | null for the interval behind `ahead`,
 * comparing now with roughly one lap ago.
 */
export function intervalTrend(history, ahead, behind, timeSec) {
	const samples = history?.[linkKey(ahead, behind)];
	if (!samples || samples.length < 2) return null;
	const now = samples[samples.length - 1];
	const target = timeSec - TREND_WINDOW_SEC;
	let past = samples[0];
	for (const sample of samples) {
		if (sample[0] <= target) past = sample;
		else break;
	}
	if (now[0] - past[0] < TREND_WINDOW_SEC * 0.5) return null; // not enough history
	const delta = now[1] - past[1];
	if (delta <= -TREND_DEADBAND) return 'closing';
	if (delta >= TREND_DEADBAND) return 'opening';
	return 'holding';
}

export function ordinal(n) {
	const value = Number(n);
	if (!Number.isFinite(value)) return '';
	const mod100 = value % 100;
	if (mod100 >= 11 && mod100 <= 13) return `${value}TH`;
	return `${value}${{ 1: 'ST', 2: 'ND', 3: 'RD' }[value % 10] || 'TH'}`;
}

export function surname(fullName, fallback) {
	const parts = String(fullName || '').trim().split(/\s+/);
	return (parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || fallback || '').toUpperCase();
}
