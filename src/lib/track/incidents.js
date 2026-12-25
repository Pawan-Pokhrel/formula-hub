/**
 * Track incidents for the replay map: where and when cars retired or stopped.
 *
 * - `retired`: a DNF car's last position on track, from its retirement time.
 * - `retired_pits`: a DNF whose retirement falls inside a pit stop (car pulled
 *   into the garage); placed where the car parked.
 * - `stopped`: a car stationary on track for STOP_MIN_SEC or more that then
 *   rejoined (spin, stall, stuck in gravel), outside pit stops and red flags.
 *
 * Each incident is linked to the race-control flag it most likely caused.
 */

/** Movement per second below this (normalised track units, ~3 m/s) is "stopped". */
export const STOP_SPEED = 0.0006;
/** A stop must last at least this long (s) to be reported. */
export const STOP_MIN_SEC = 10;
/**
 * A real stop slows down first; a telemetry dropout freezes the car at full
 * speed. The second before a stop must be slower than this share of the
 * driver's median speed.
 */
export const STOP_DECEL_SHARE = 0.35;
/**
 * Car positions are snapped to the racing line, so a car in the pit lane can
 * look parked near the entry or exit. Stops this close to a pit stop are ignored.
 */
export const PIT_MARGIN_SEC = 40;
/** Seconds after an incident during which its callout shows on its own. */
export const FRESH_SEC = 15;

const FLAG_SEVERITY = ['Red', 'SC', 'VSC', 'DoubleYellow', 'Yellow'];
const GENERIC_REASONS = new Set(['', 'retired', 'dnf', 'did not finish', 'not classified']);

const FLAG_TEXT = {
	Red: 'Red flag',
	SC: 'Safety Car deployed',
	VSC: 'Virtual Safety Car',
	DoubleYellow: 'Double yellow',
	Yellow: 'Yellow flag',
};

function pitWindowsFor(pitStops) {
	const out = {};
	for (const stop of pitStops || []) {
		const start = Number(stop?.time_sec);
		if (!stop?.abbr || !Number.isFinite(start)) continue;
		const duration = Number(stop.duration_sec);
		const end = start + (Number.isFinite(duration) && duration > 0 ? duration : 25);
		(out[stop.abbr] ||= []).push([start, end]);
	}
	return out;
}

function pointAt(positions, abbr, timeSec, sampleRate) {
	const pos = positions?.[abbr];
	if (!pos?.x?.length) return null;
	const idx = Math.max(0, Math.min(Math.floor(timeSec * sampleRate), pos.x.length - 1));
	const x = Number(pos.x[idx]);
	const y = Number(pos.y[idx]);
	return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/** The most serious flag raised from `from` to `to` (race-clock seconds). */
function linkedFlag(flags, from, to) {
	const near = (flags || []).filter((f) => {
		const start = Number(f?.start_sec);
		return Number.isFinite(start) && start >= from && start <= to;
	});
	for (const type of FLAG_SEVERITY) {
		const hit = near.find((f) => f.type === type);
		if (hit) return { type, sector: hit.scope === 'Sector' ? hit.sector ?? null : null };
	}
	return null;
}

export function flagText(flag) {
	if (!flag) return '';
	const base = FLAG_TEXT[flag.type] || flag.type;
	return flag.sector != null ? `${base} · sector ${flag.sector}` : base;
}

function cleanReason(detail) {
	const text = String(detail || '').trim();
	return GENERIC_REASONS.has(text.toLowerCase()) ? '' : text;
}

/**
 * @param {object} data track payload
 * @param {{ retirementTime: (info, lapStarts) => number|null, lapAt: (lapStarts, t) => number }} helpers
 */
export function buildIncidents(data, { retirementTime, lapAt }) {
	if (!data?.drivers || !data?.positions) return [];
	const sr = Number(data.info?.sample_rate) || 1;
	const lapStarts = data.lap_starts || [];
	const totalLaps = Number(data.info?.total_laps) || 0;
	const raceEnd = Number(lapStarts[totalLaps]) || Number(data.info?.duration_sec) || Infinity;
	const stopsFrom = Number(lapStarts[1]) || Number(lapStarts[0]) + 120 || 120;
	const pits = pitWindowsFor(data.pit_stops);
	const reds = (data.flags || [])
		.filter((f) => f.type === 'Red')
		.map((f) => [Number(f.start_sec) - 30, Number(f.end_sec) || Infinity]);
	const incidents = [];

	for (const [abbr, info] of Object.entries(data.drivers)) {
		const retiredAt =
			info?.status === 'DNF' ? retirementTime(info, lapStarts) : null;

		// Retirement
		if (retiredAt != null && Number.isFinite(retiredAt)) {
			const pitWindow = (pits[abbr] || []).find(
				([start, end]) => retiredAt >= start - 5 && retiredAt <= end + 60
			);
			// Shown from pit entry (or the moment it stopped), placed where the car
			// ended up: on track, or parked in the pit lane / garage.
			const at = pitWindow ? pitWindow[0] : retiredAt;
			const point = pointAt(data.positions, abbr, retiredAt, sr);
			if (point) {
				incidents.push({
					id: `ret-${abbr}`,
					abbr,
					kind: pitWindow ? 'retired_pits' : 'retired',
					start: at,
					end: Infinity,
					lap: lapAt(lapStarts, at),
					...point,
					reason: cleanReason(info.status_detail),
					flag: pitWindow ? null : linkedFlag(data.flags, at - 15, at + 90),
				});
			}
		}

		// Stops on track that the car recovered from
		const pos = data.positions[abbr];
		if (!pos?.x?.length) continue;
		const step = Math.max(1, Math.round(sr));
		const lastSec = Math.min(
			Math.floor((pos.x.length - 1) / step),
			Math.floor(Math.min(raceEnd, retiredAt ?? Infinity)) - 1
		);
		const sampled = [];
		for (let sec = Math.ceil(stopsFrom); sec <= lastSec; sec += 5) {
			const i0 = (sec - 1) * step;
			const i1 = sec * step;
			sampled.push(Math.hypot(pos.x[i1] - pos.x[i0], pos.y[i1] - pos.y[i0]));
		}
		sampled.sort((a, b) => a - b);
		const medianMove = sampled[Math.floor(sampled.length / 2)] || 0;
		const movedAt = (sec) => {
			const i0 = (sec - 1) * step;
			const i1 = sec * step;
			if (i0 < 0 || i1 >= pos.x.length) return Infinity;
			return Math.hypot(pos.x[i1] - pos.x[i0], pos.y[i1] - pos.y[i0]);
		};
		let runStart = null;
		for (let sec = Math.ceil(stopsFrom); sec <= lastSec + 1; sec++) {
			const i0 = (sec - 1) * step;
			const i1 = sec * step;
			const moved =
				sec > lastSec ?
					Infinity
				:	Math.hypot(pos.x[i1] - pos.x[i0], pos.y[i1] - pos.y[i0]);
			const stopped = Number.isFinite(moved) && moved < STOP_SPEED;
			if (stopped && runStart == null) runStart = sec - 1;
			if (!stopped && runStart != null) {
				const runEnd = sec - 1;
				const resumed = sec <= lastSec;
				const inPit = (pits[abbr] || []).some(
					([start, end]) => runEnd >= start - PIT_MARGIN_SEC && runStart <= end + PIT_MARGIN_SEC
				);
				const redFlag = reds.some(([start, end]) => runEnd >= start && runStart <= end);
				const sloweredFirst = movedAt(runStart) < medianMove * STOP_DECEL_SHARE;
				if (
					resumed &&
					sloweredFirst &&
					!inPit &&
					!redFlag &&
					runEnd - runStart >= STOP_MIN_SEC
				) {
					const point = pointAt(data.positions, abbr, runStart, sr);
					if (point) {
						incidents.push({
							id: `stop-${abbr}-${runStart}`,
							abbr,
							kind: 'stopped',
							start: runStart,
							end: runEnd,
							lap: lapAt(lapStarts, runStart),
							...point,
							reason: '',
							flag: linkedFlag(data.flags, runStart - 10, runEnd + 10),
						});
					}
				}
				runStart = null;
			}
		}
	}

	return incidents.sort((a, b) => a.start - b.start);
}

/** Incidents shown on the map at replay time `t`. */
export function visibleIncidents(incidents, t) {
	return incidents.filter((inc) =>
		inc.kind === 'stopped' ?
			t >= inc.start && t <= inc.end + 3
		:	t >= inc.start
	);
}

/** The driver currently stopped on track, if any. */
export function stoppedDrivers(incidents, t) {
	const out = new Set();
	for (const inc of incidents) {
		if (inc.kind === 'stopped' && t >= inc.start && t <= inc.end) out.add(inc.abbr);
	}
	return out;
}

/** Feed events for the race feed. */
export function incidentFeedEvents(incidents, drivers) {
	return incidents.map((inc) => {
		const name = drivers?.[inc.abbr]?.full_name || inc.abbr;
		const flag = flagText(inc.flag);
		const title =
			inc.kind === 'stopped' ? `${inc.abbr} STOPPED`
			: inc.kind === 'retired_pits' ? `${inc.abbr} RETIRES IN PITS`
			: `${inc.abbr} OUT`;
		const parts =
			inc.kind === 'stopped' ?
				[`${name} stationary for ${Math.round(inc.end - inc.start)}s`, flag]
			:	[name, inc.reason, flag];
		return {
			type: inc.kind === 'stopped' ? 'stopped' : 'retirement',
			lap: inc.lap,
			time_sec: inc.start,
			color: inc.kind === 'stopped' ? '#f59e0b' : '#ef4444',
			title,
			detail: parts.filter(Boolean).join(' · '),
			abbr: inc.abbr,
			incidentId: inc.id,
		};
	});
}
