'use client';

import { getTelemetryDriverImage } from '@/components/telemetry/telemetryUiUtils';
import { logActivity } from '@/lib/api/historyApi';
import {
	buildCompoundByLap,
	buildPitLaneLaps,
	compoundAt,
	detectBattleTrains,
	hasDrs,
	intervalTrend,
	isNeutralised,
	recordIntervals,
	surname,
} from '@/lib/track/battles';
import {
	buildIncidents,
	FRESH_SEC,
	flagText,
	incidentFeedEvents,
	stoppedDrivers,
	visibleIncidents,
} from '@/lib/track/incidents';
import { finishSeconds, gapAtLine, hasLineTimes, raceResult } from '@/lib/track/finish';
import { carLap, currentLap, lapStartSecond, lastCompletedLap } from '@/lib/track/laps';
import RaceFinishCard from './RaceFinishCard';
import TimingTower from './TimingTower';
import { useOvertakeOdds } from './useOvertakeOdds';
import {
	getOvertakeModelMetadata,
	getSessionData,
	getYearSchedule,
	toggleTrackFavorite,
} from '@/lib/api/trackApi';
import { useAuth } from '@/providers/AuthProvider';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	FaCalendarAlt,
	FaChevronDown,
	FaChevronLeft,
	FaCloudRain,
	FaCompress,
	FaExchangeAlt,
	FaExclamationTriangle,
	FaExpand,
	FaFastBackward,
	FaFastForward,
	FaFlag,
	FaFlagCheckered,
	FaMapMarkerAlt,
	FaPause,
	FaPlay,
	FaRedo,
	FaStar,
	FaStepBackward,
	FaStepForward,
	FaSun,
	FaTimes,
	FaTint,
	FaWind,
} from 'react-icons/fa';
import { getTeamColor } from '@/lib/teams';

/* ================================================================== */
/*  Helpers                                                            */
/* ================================================================== */
function CustomOvertakeDropdown({
	label,
	value,
	options,
	onChange,
	placeholder,
	disabled,
}) {
	const [isOpen, setIsOpen] = useState(false);
	const dropdownRef = useRef(null);

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
				setIsOpen(false);
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const selectedOption = options.find((o) => o.abbr === value);

	return (
		<div
			className="relative w-full"
			ref={dropdownRef}
		>
			<div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 block mb-1.5">
				{label}
			</div>
			<button
				type="button"
				onClick={() => !disabled && setIsOpen(!isOpen)}
				disabled={disabled}
				className={`flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-left transition-colors hover:border-red-500/50 hover:bg-black/60 focus:bg-white/5 disabled:opacity-50`}
			>
				{selectedOption ?
					<div className="flex items-center gap-3">
						<div className="relative h-6 w-6 overflow-hidden rounded-full border border-white/20 bg-white/10 shadow-sm">
							<Image
								key={selectedOption.abbr}
								src={`/images/drivers/${selectedOption.abbr}.png`}
								alt={selectedOption.abbr}
								fill
								className="object-cover object-top"
								onError={(e) => {
									e.currentTarget.style.display = 'none';
								}}
							/>
						</div>
						<div className="flex flex-col">
							<span className="text-sm font-bold text-white leading-none">
								{selectedOption.abbr}
							</span>
							<span className="text-[9px] font-mono text-gray-400 mt-0.5 uppercase">
								{selectedOption.currentPosition ?
									`P${selectedOption.currentPosition}`
								:	`G${selectedOption.gridPosition}`}
							</span>
						</div>
					</div>
				:	<span className="text-sm text-gray-500 py-1">{placeholder}</span>}
				<FaChevronDown
					className={`text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
					size={12}
				/>
			</button>

			{isOpen && (
				<div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-[#121215] shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-3xl styled-scrollbar">
					{options.map((option) => (
						<button
							key={option.abbr}
							onClick={() => {
								onChange(option.abbr);
								setIsOpen(false);
							}}
							className="flex w-full items-center gap-3 border-b border-white/5 py-2.5 px-3 text-left transition hover:bg-red-600/20 active:bg-red-600/40"
						>
							<div className="relative h-7 w-7 overflow-hidden rounded-full border border-white/20 bg-white/10">
								<Image
									src={`/images/drivers/${option.abbr}.png`}
									alt={option.abbr}
									fill
									className="object-cover object-top"
									onError={(e) => {
										e.currentTarget.style.display = 'none';
									}}
								/>
							</div>
							<div className="flex flex-col">
								<span className="text-sm font-bold text-white leading-none">
									{option.abbr}
								</span>
								<span className="text-[10px] font-mono text-gray-400 mt-0.5">
									{option.currentPosition ?
										`P${option.currentPosition}`
									:	`G${option.gridPosition}`}
								</span>
							</div>
						</button>
					))}
				</div>
			)}
		</div>
	);
}
/* ================================================================== */

/** Format seconds → "MM:SS" */
/** Gap to the car ahead (s) that counts as a live fight in the opportunities list. */
const OPPORTUNITY_GAP = 2.0;

function formatTime(sec) {
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Format lap time seconds → "M:SS.sss" */
function formatLapTime(sec) {
	if (sec == null || sec <= 0) return '—';
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function selectBattleIndex(trains, pickedDrivers) {
	if (!pickedDrivers?.length || !trains.length) return 0;
	let best = 0;
	let bestOverlap = 0;
	trains.forEach((train, index) => {
		const overlap = train.drivers.filter((d) => pickedDrivers.includes(d)).length;
		if (overlap > bestOverlap) {
			best = index;
			bestOverlap = overlap;
		}
	});
	return best;
}

function formatGapValue(
	sec,
	{ showPlus = true, fallback = '—', zeroFloor = 0.0005 } = {}
) {
	if (sec == null || !Number.isFinite(Number(sec))) return fallback;
	const numeric = Math.abs(Number(sec)) < zeroFloor ? 0 : Number(sec);
	if (numeric === 0) return `${showPlus ? '+' : ''}0.000`;
	const sign =
		numeric > 0 ?
			showPlus ? '+'
			:	''
		:	'-';
	return `${sign}${Math.abs(numeric).toFixed(3)}`;
}

function formatProbability(prob) {
	if (prob == null || !Number.isFinite(Number(prob))) return '—';
	return `${(Number(prob) * 100).toFixed(1)}%`;
}

const CAUTION_CROWN_TYPES = new Set(['Yellow', 'DoubleYellow', 'SC', 'VSC']);

function shouldShowLeaderCrown(flags) {
	return (
		Array.isArray(flags) &&
		flags.some((flag) => CAUTION_CROWN_TYPES.has(flag?.type))
	);
}

function isRaceOrderEntryActive(entry) {
	if (!entry) return false;
	const status = String(entry.status || '').toUpperCase();
	return entry.active !== false && !entry.finished && !['DNF', 'DNS', 'DSQ'].includes(status);
}

function isDriverSelectableForOvertake(entry) {
	return isRaceOrderEntryActive(entry);
}

function getCompletedLapCount(currentLap, isPreRaceState) {
	if (isPreRaceState) return 0;
	return Math.max(0, Number(currentLap || 0) - 1);
}

function getDriverSortPosition(info, fallback) {
	const grid = Number(info?.grid_position);
	if (Number.isFinite(grid) && grid > 0) return grid;
	return fallback;
}

function buildGridBoard(drivers) {
	const entries = Object.entries(drivers || {});
	const driverCount = entries.length;

	return entries
		.map(([abbr, info], index) => ({
			abbr,
			position: getDriverSortPosition(info, driverCount + index + 1),
			officialPos: getDriverSortPosition(info, driverCount + index + 1),
			gridPosition: getDriverSortPosition(info, driverCount + index + 1),
			gapAhead: null,
			gapLeader: null,
			progressLaps: 0,
			laps: 0,
			active: info?.status !== 'DNS',
			status: info?.status === 'DNS' ? 'DNS' : '',
		}))
		.sort((a, b) => a.position - b.position)
		.map((entry, index) => ({
			...entry,
			position: index + 1,
		}));
}

function getTimingSampleIndex(timeSec, maxIndex) {
	if (!Number.isFinite(timeSec) || maxIndex <= 0) return 0;
	return Math.max(0, Math.min(Math.floor(timeSec), maxIndex));
}

/**
 * Pre-compute race insights/events for the entire race.
 * Returns an array of events sorted by time.
 */
function precomputeRaceInsights(data, boards, finishAt) {
	const events = [];
	const {
		drivers,
		race_positions,
		lap_times,
		pit_stops,
		flags,
		info,
		lap_starts,
	} = data;
	const totalLaps = info?.total_laps ?? 0;

	// 1. Formation lap / Race start
	events.push({
		type: 'race_start',
		lap: 1,
		time_sec: 0,
		icon: 'flag',
		color: 'green',
		title: 'LIGHTS OUT',
		detail: 'Race Start — Formation lap complete',
	});

	// 2. Overtakes — detect position changes between laps
	if (race_positions) {
		const abbrs = Object.keys(race_positions);
		for (let lap = 2; lap <= totalLaps; lap++) {
			for (const abbr of abbrs) {
				const prevPos = race_positions[abbr]?.[String(lap - 1)];
				const currPos = race_positions[abbr]?.[String(lap)];
				if (prevPos != null && currPos != null && currPos < prevPos) {
					// Driver gained positions — who did they overtake?
					const overtaken = abbrs.filter((other) => {
						const otherPrev = race_positions[other]?.[String(lap - 1)];
						const otherCurr = race_positions[other]?.[String(lap)];
						return (
							otherPrev != null &&
							otherCurr != null &&
							otherCurr > otherPrev &&
							otherPrev < prevPos &&
							otherCurr >= currPos
						);
					});
					const posGain = prevPos - currPos;
					const t = lap_starts?.[lap] ?? lap * 90;
					events.push({
						type: 'overtake',
						lap,
						time_sec: t,
						icon: 'exchange',
						color: drivers[abbr]?.color || '#fff',
						title: `${abbr} OVERTAKE`,
						detail: `P${prevPos} → P${currPos}${overtaken.length ? ` (passed ${overtaken.join(', ')})` : ''}`,
						abbr,
					});
				}
			}
		}
	}

	// 3. Fastest laps, each at the moment that car finished it
	const bestOfLap = new Map();
	for (const [abbr, laps] of Object.entries(lap_times || {})) {
		for (const [lap, time] of Object.entries(laps)) {
			// Some older replays hold a flat 90 s where the first lap's time is unknown
			if (lap === '1' && time === 90) continue;
			if (time != null && !(bestOfLap.get(lap)?.time <= time)) {
				const row = data.strategy_driver_laps?.[abbr]?.find((r) => r.lap === Number(lap));
				const end = row?.end_sec ?? lap_starts?.[lap] ?? lap * 90;
				bestOfLap.set(lap, { abbr, lap: Number(lap), time, end });
			}
		}
	}
	let bestTime = Infinity;
	for (const best of [...bestOfLap.values()].sort((a, b) => a.end - b.end)) {
		if (best.time >= bestTime) continue;
		bestTime = best.time;
		events.push({
			type: 'fastest_lap',
			lap: best.lap,
			time_sec: best.end,
			icon: 'tachometer',
			color: '#a855f7',
			title: `${best.abbr} FASTEST LAP`,
			detail: `${formatLapTime(best.time)} on Lap ${best.lap}`,
			abbr: best.abbr,
			lapTime: formatLapTime(best.time),
		});
	}

	// 4. Pit stops
	if (pit_stops) {
		for (const ps of pit_stops) {
			events.push({
				type: 'pit_stop',
				lap: ps.lap,
				time_sec: ps.time_sec,
				icon: 'wrench',
				color: '#f59e0b',
				title: `${ps.abbr} PIT STOP`,
				detail: `Lap ${ps.lap}${ps.duration_sec ? ` — ${ps.duration_sec.toFixed(1)}s` : ''}`,
				abbr: ps.abbr,
			});
		}
	}

	// 5. SC / VSC / Red flags from flag events
	if (flags) {
		for (const f of flags) {
			if (['SC', 'VSC', 'Red'].includes(f.type)) {
				const lap = currentLap(lap_starts, f.start_sec);
				const labelMap = {
					SC: 'SAFETY CAR',
					VSC: 'VIRTUAL SAFETY CAR',
					Red: 'RED FLAG',
				};
				const colorMap = { SC: '#fbbf24', VSC: '#f59e0b', Red: '#ef4444' };
				events.push({
					type: 'hazard',
					lap,
					time_sec: f.start_sec,
					icon: f.type === 'Red' ? 'times' : 'exclamation',
					color: colorMap[f.type] || '#fbbf24',
					title: labelMap[f.type] || f.type,
					detail: f.message || `Lap ${lap}`,
				});
			}
		}
	}

	// 6. DNF/DSQ milestones
	for (const [abbr, drvInfo] of Object.entries(drivers)) {
		if (drvInfo.status === 'DNF' || drvInfo.status === 'DSQ') {
			const t = getRetirementTime(drvInfo, lap_starts) ?? 0;
			const completedLaps = Number(drvInfo.laps_completed);
			const lap = Number.isFinite(completedLaps) ?
				completedLaps
			:	currentLap(lap_starts, t);
			events.push({
				type: 'retirement',
				lap,
				time_sec: t,
				icon: 'skull',
				color: '#ef4444',
				title: `${abbr} ${drvInfo.status}`,
				detail: `${drvInfo.status_detail || 'Retired'} — Lap ${lap}`,
				abbr,
			});
		}
	}

	// 7. Major race milestones
	if (totalLaps > 0) {
		// Pit window (usually lap ~15-20 for a standard race)
		const pitWindowLap = Math.max(8, Math.round(totalLaps * 0.25));
		const pitWindowT = lap_starts?.[pitWindowLap - 1] ?? (pitWindowLap - 1) * 90;
		events.push({
			type: 'milestone',
			lap: pitWindowLap,
			time_sec: pitWindowT,
			icon: 'wrench',
			color: '#64748b',
			title: 'PIT WINDOW OPENS',
			detail: `Typical first stop window — Lap ${pitWindowLap}`,
		});

		// Half distance
		const halfLap = Math.floor(totalLaps / 2);
		if (halfLap > 0) {
			const halfT = lap_starts?.[halfLap] ?? halfLap * 90;
			events.push({
				type: 'milestone',
				lap: halfLap,
				time_sec: halfT,
				icon: 'flag',
				color: '#64748b',
				title: 'HALF DISTANCE',
				detail: `${halfLap} of ${totalLaps} laps done`,
			});
		}

		// Counted when the leader starts the first of those laps
		for (const [toGo, title, color] of [
			[10, '10 LAPS TO GO', '#f97316'],
			[5, '5 LAPS TO GO', '#ef4444'],
			[1, 'FINAL LAP', '#22c55e'],
		]) {
			const lap = totalLaps - toGo + 1;
			if (lap < 1 || (toGo > 1 && lap === 1)) continue;
			events.push({
				type: 'milestone',
				lap,
				time_sec: lap_starts?.[lap - 1] ?? (lap - 1) * 90,
				icon: toGo === 1 ? 'checkered' : 'flag',
				color,
				title,
				detail: `The leader starts lap ${lap} of ${totalLaps}`,
			});
		}
	}

	// 8. The first three across the line
	const finalBoard = boards?.[boards.length - 1] || [];
	for (const entry of finalBoard.filter((e) => e.finished).slice(0, hasLineTimes(data) ? 3 : 1)) {
		const gap = gapAtLine(entry, drivers[entry.abbr], totalLaps);
		events.push({
			type: 'finish',
			lap: totalLaps,
			time_sec: finishAt[entry.abbr],
			icon: 'checkered',
			color: drivers[entry.abbr]?.color || '#fff',
			title: entry.position === 1 ? `CHEQUERED FLAG · ${entry.abbr}` : `${entry.abbr} P${entry.position}`,
			detail: entry.position === 1 ? 'First across the line' : `${gap} at the line`,
			abbr: entry.abbr,
		});
	}

	// Sort by time
	events.sort((a, b) => a.time_sec - b.time_sec);
	return events;
}

/** When a car stopped, or null if it took the flag. */
function getRetirementTime(driverInfo, lapStarts) {
	const status = driverInfo?.status;
	if (status !== 'DNF' && !(status === 'DSQ' && driverInfo.retired_at_sec != null)) return null;
	const explicitTime = Number(driverInfo?.retired_at_sec);
	if (
		driverInfo?.retired_at_sec != null &&
		Number.isFinite(explicitTime)
	) {
		return explicitTime;
	}

	const completedLaps = Number(driverInfo?.laps_completed);
	if (Number.isFinite(completedLaps) && completedLaps > 0) {
		return Number(lapStarts?.[Math.floor(completedLaps)] ?? completedLaps * 90);
	}
	return null;
}

/** Year range for the selector */
const YEAR_OPTIONS = [];
for (let y = new Date().getFullYear(); y >= 2018; y--) YEAR_OPTIONS.push(y);

/** Inline flag image component using actual PNG flags */
function CountryFlag({ country, size = 20, className = '' }) {
	const code = getCountryCode(country);

	if (country == 'United Kingdom')
		return (
			<Image
				src={`/images/flags/gbr.png`}
				alt={country || 'flag'}
				width={size}
				height={Math.round(size * 0.67)}
				className={`inline-block rounded-[3px] object-cover ${className}`}
				style={{ width: size, height: Math.round(size * 0.67) }}
				unoptimized
			/>
		);

	if (!code)
		return (
			<FaFlagCheckered
				className={`text-gray-500 ${className}`}
				style={{ width: size, height: size }}
			/>
		);

	return (
		<Image
			src={`/images/flags/${code}.png`}
			alt={country || 'flag'}
			width={size}
			height={Math.round(size * 0.67)}
			className={`inline-block rounded-[3px] object-cover ${className}`}
			style={{ width: size, height: Math.round(size * 0.67) }}
			unoptimized
		/>
	);
}

/** Country name → short code for flag PNG filenames (e.g., aus.png, uae.png) */
const COUNTRY_CODES = {
	Australia: 'aus',
	Bahrain: 'bhr',
	'Saudi Arabia': 'sau',
	Japan: 'jpn',
	China: 'chn',
	USA: 'usa',
	'United States': 'usa',
	Italy: 'ita',
	Monaco: 'mon',
	Canada: 'can',
	Spain: 'esp',
	Austria: 'aut',
	'Great Britain': 'gbr',
	UK: 'gbr',
	Hungary: 'hun',
	Belgium: 'bel',
	Netherlands: 'ned',
	Singapore: 'sgp',
	Mexico: 'mex',
	Brazil: 'bra',
	'United Arab Emirates': 'uae',
	UAE: 'uae',
	'Abu Dhabi': 'uae',
	Azerbaijan: 'aze',
	France: 'fra',
	Germany: 'ger',
	Portugal: 'por',
	Russia: 'rus',
	Turkey: 'tur',
	Qatar: 'qat',
	'Las Vegas': 'usa',
	Miami: 'usa',
};
function getCountryCode(country) {
	if (!country) return null;
	if (COUNTRY_CODES[country]) return COUNTRY_CODES[country];
	for (const [k, v] of Object.entries(COUNTRY_CODES)) {
		if (
			country.toLowerCase().includes(k.toLowerCase()) ||
			k.toLowerCase().includes(country.toLowerCase())
		)
			return v;
	}
	return null;
}

function DriverPicker({
	label,
	helper,
	value,
	options,
	isOpen,
	onToggle,
	onSelect,
	placeholder,
}) {
	const selectedOption =
		options.find((option) => option.abbr === value) || null;

	return (
		<div className="relative">
			<span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 block mb-1.5">
				{label}
			</span>
			{helper && <p className="mb-2 text-[11px] text-gray-500">{helper}</p>}
			<button
				type="button"
				onClick={onToggle}
				className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-3 py-2.5 text-left text-white transition-all hover:border-white/20"
			>
				{selectedOption ?
					<>
						<div className="relative h-11 w-11 overflow-hidden rounded-xl border border-white/10 bg-black/50 shrink-0">
							<Image
								src={
									getTelemetryDriverImage(selectedOption.abbr, 2026) ||
									`/images/drivers/${selectedOption.abbr}.png`
								}
								alt={selectedOption.abbr}
								fill
								sizes="44px"
								className="object-cover object-top"
							/>
						</div>
						<div className="min-w-0 flex-1">
							<div className="flex items-center gap-2">
								<span className="text-sm font-bold text-white">
									{selectedOption.abbr}
								</span>
								<span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold text-gray-300">
									G{selectedOption.gridPosition}
								</span>
								{selectedOption.currentPosition && (
									<span className="text-[10px] font-medium text-gray-400">
										P{selectedOption.currentPosition}
									</span>
								)}
							</div>
							<p className="truncate text-[11px] text-gray-500">
								{selectedOption.info?.team || 'Current runner'}
							</p>
						</div>
					</>
				:	<div className="flex-1">
						<div className="text-sm font-semibold text-gray-200">
							{placeholder}
						</div>
						<p className="text-[11px] text-gray-500">
							Choose from active drivers only.
						</p>
					</div>
				}
				<FaChevronDown
					className={`shrink-0 text-[12px] text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
				/>
			</button>

			{isOpen && (
				<div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-80 overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0a0d]/95 p-2 shadow-2xl backdrop-blur-xl">
					{options.map((option) => {
						const isSelected = option.abbr === value;
						return (
							<button
								key={`${label}-${option.abbr}`}
								type="button"
								onClick={() => onSelect(option.abbr)}
								className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all ${
									isSelected ?
										'bg-red-500/12 ring-1 ring-red-500/20'
									:	'hover:bg-white/6'
								}`}
							>
								<div className="relative h-12 w-12 overflow-hidden rounded-xl border border-white/10 bg-black/50 shrink-0">
									<Image
										src={
											getTelemetryDriverImage(option.abbr, 2026) ||
											`/images/drivers/${option.abbr}.png`
										}
										alt={option.abbr}
										fill
										sizes="48px"
										className="object-cover object-top"
									/>
								</div>
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2">
										<span className="text-sm font-bold text-white">
											{option.abbr}
										</span>
										<span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold text-gray-300">
											G{option.gridPosition}
										</span>
										{option.currentPosition && (
											<span className="text-[10px] font-medium text-gray-400">
												P{option.currentPosition}
											</span>
										)}
									</div>
									<p className="truncate text-[11px] text-gray-500">
										{option.info?.team || 'Current runner'}
									</p>
								</div>
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
}

/* ================================================================== */
/*  Track-position computation (precomputed once on data load)         */
/* ================================================================== */

/** Cumulative arc-length [0…1] along the track outline. */
function buildTrackArcLength(trackX, trackY) {
	const n = trackX.length;
	const cum = new Float32Array(n);
	for (let i = 1; i < n; i++) {
		const dx = trackX[i] - trackX[i - 1];
		const dy = trackY[i] - trackY[i - 1];
		cum[i] = cum[i - 1] + Math.sqrt(dx * dx + dy * dy);
	}
	const total = cum[n - 1] || 1;
	for (let i = 0; i < n; i++) cum[i] /= total;
	return cum;
}

/** Nearest-point track parameter (0–1) with strided search. */
function getTrackParameter(px, py, trackX, trackY, arcLen, stride = 3) {
	let minDist = Infinity;
	let best = 0;
	for (let i = 0; i < trackX.length; i += stride) {
		const dx = px - trackX[i];
		const dy = py - trackY[i];
		const d = dx * dx + dy * dy;
		if (d < minDist) {
			minDist = d;
			best = arcLen[i];
		}
	}
	return best;
}

/**
 * Pre-compute race-position boards at every 1 Hz sample.
 *
 * PRIMARY: uses `data.race_positions` from the backend (FastF1's actual
 *          Position column per lap) for an authoritative leaderboard.
 * FALLBACK: heuristic laps + track-parameter scoring.
 *
 * Returns boards[sampleIdx] = [{abbr, position, laps, active, status}, …]
 */
function precomputeRacePositions(data, finishAt) {
	const { drivers, info, lap_starts } = data;
	const rp = data.race_positions;
	const secondLevel = data.second_level_timing || {};
	const driverCount = Object.keys(drivers).length;
	const durationSec = Math.max(0, Math.round(info?.duration_sec || 0));
	const maxSamples = Math.max(
		durationSec + 1,
		...Object.values(secondLevel).map((entry) => entry?.position?.length || 0),
		1
	);
	const gridBoard = buildGridBoard(drivers);

	// A crash on the last lap can be timed at the very end; show it by the last second.
	const lastSecond = Math.floor(info?.duration_sec || 0) || Infinity;
	const retiredAtSecond = {};
	for (const [abbr, drvInfo] of Object.entries(drivers)) {
		const retiredAt = getRetirementTime(drvInfo, lap_starts);
		if (retiredAt != null) {
			retiredAtSecond[abbr] = Math.min(Math.floor(retiredAt), lastSecond - 1);
		}
	}

	const boards = new Array(maxSamples);

	for (let s = 0; s < maxSamples; s++) {
		if (s === 0) {
			boards[s] = gridBoard.map((entry) => ({ ...entry }));
			continue;
		}

		const board = [];
		const timeSec = s;
		const lapsDone = lastCompletedLap(lap_starts, timeSec);
		const leaderLap = currentLap(lap_starts, timeSec);

		for (const abbr of Object.keys(drivers)) {
			const drvInfo = drivers[abbr];
			const timingRow = secondLevel[abbr] || {};
			const timingIndex = getTimingSampleIndex(
				timeSec,
				Math.max(
					(timingRow.position?.length || 1) - 1,
					(timingRow.gap_ahead?.length || 1) - 1,
					(timingRow.gap_leader?.length || 1) - 1,
					(timingRow.progress_laps?.length || 1) - 1
				)
			);

			if (drvInfo.status === 'DNS') {
				board.push({
					abbr,
					position: driverCount,
					officialPos: driverCount,
					gridPosition: getDriverSortPosition(drvInfo, driverCount),
					laps: 0,
					progressLaps: 0,
					gapAhead: null,
					gapLeader: null,
					active: false,
					status: 'DNS',
				});
				continue;
			}

			const isRetired =
				abbr in retiredAtSecond && timeSec > retiredAtSecond[abbr];
			const secondLevelPos = Number(timingRow.position?.[timingIndex]);
			const gapAhead = Number(timingRow.gap_ahead?.[timingIndex]);
			const gapLeader = Number(timingRow.gap_leader?.[timingIndex]);
			const progressLaps = Number(timingRow.progress_laps?.[timingIndex]);

			let officialPos = null;
			if (Number.isFinite(secondLevelPos) && secondLevelPos > 0) {
				officialPos = secondLevelPos;
			} else if (rp && rp[abbr]) {
				for (let l = lapsDone; l >= 1; l--) {
					const p = rp[abbr][String(l)];
					if (p != null) {
						officialPos = p;
						break;
					}
				}
				// If no data yet (before first lap), use grid position
				if (officialPos == null) {
					officialPos = drvInfo.grid_position || driverCount;
				}
			} else {
				officialPos = drvInfo.grid_position || driverCount;
			}

			if (isRetired && drvInfo.finish_position) {
				officialPos = drvInfo.finish_position;
			}

			const finalStatus = drvInfo.status || '';
			const isDNFType = finalStatus === 'DNF' || finalStatus === 'DSQ';
			const dynamicStatus =
				isDNFType ?
					isRetired ? finalStatus
					:	''
				:	finalStatus;

			board.push({
				abbr,
				laps:
					Number.isFinite(progressLaps) ?
						Math.max(1, Math.floor(progressLaps))
					:	leaderLap,
				progressLaps: Number.isFinite(progressLaps) ? progressLaps : lapsDone,
				active: !isRetired,
				finished: timeSec >= finishAt[abbr],
				status: dynamicStatus,
				officialPos,
				gridPosition: getDriverSortPosition(
					drvInfo,
					officialPos || driverCount
				),
				gapAhead: Number.isFinite(gapAhead) ? gapAhead : null,
				gapLeader: Number.isFinite(gapLeader) ? gapLeader : null,
			});
		}

		board.sort((a, b) => {
			if (a.status === 'DNS' && b.status !== 'DNS') return 1;
			if (b.status === 'DNS' && a.status !== 'DNS') return -1;
			if (!a.active && !b.active) {
				const aFp = drivers[a.abbr]?.finish_position ?? 99;
				const bFp = drivers[b.abbr]?.finish_position ?? 99;
				return aFp - bFp;
			}
			if (!a.active) return 1;
			if (!b.active) return -1;
			const aP = a.officialPos ?? 99;
			const bP = b.officialPos ?? 99;
			return aP - bP;
		});
		board.forEach((e, i) => {
			e.position = i + 1;
		});
		boards[s] = board;
	}
	return boards;
}

/* ================================================================== */
/*  Flag / hazard rendering — F1 broadcast style                       */
/* ================================================================== */

const FLAG_COLORS = {
	Yellow: {
		fill: '#fbbf24',
		border: '#d97706',
		text: '#000',
		label: 'YELLOW',
		glow: 'rgba(251,191,36,0.6)',
	},
	DoubleYellow: {
		fill: '#f59e0b',
		border: '#b45309',
		text: '#000',
		label: 'DBL YELLOW',
		glow: 'rgba(245,158,11,0.65)',
	},
	Red: {
		fill: '#ef4444',
		border: '#b91c1c',
		text: '#fff',
		label: 'RED FLAG',
		glow: 'rgba(239,68,68,0.7)',
	},
	SC: {
		fill: '#fbbf24',
		border: '#d97706',
		text: '#000',
		label: 'SAFETY CAR',
		glow: 'rgba(251,191,36,0.5)',
	},
	VSC: {
		fill: '#fbbf24',
		border: '#d97706',
		text: '#000',
		label: 'VSC',
		glow: 'rgba(251,191,36,0.45)',
	},
};

/** Get active flags at a given time in seconds. */
function getActiveFlags(flags, timeSec) {
	if (!flags || flags.length === 0) return [];
	return flags.filter(
		(f) => timeSec >= f.start_sec && (f.end_sec == null || timeSec < f.end_sec)
	);
}

/**
 * Draw F1-broadcast-style flag zones on the track.
 * Affected sections get a thick colored overlay that pulses,
 * similar to how Yellow zones appear in official F1 broadcasts.
 */
function drawFlagZones(ctx, w, h, trackX, trackY, activeFlags) {
	if (!activeFlags || activeFlags.length === 0) return;

	const n = trackX.length;
	if (n < 2) return;

	const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300);

	for (const flag of activeFlags) {
		const cfg = FLAG_COLORS[flag.type];
		// Without a known place, a coloured stretch of track would be a guess.
		if (!cfg || flag.sector_start === null) continue;

		const startFrac = flag.sector_start ?? 0;
		const endFrac = flag.sector_end ?? 1;

		const iStart = Math.max(0, Math.floor(startFrac * (n - 1)));
		const iEnd = Math.min(Math.ceil(endFrac * (n - 1)), n - 1);

		if (iStart >= iEnd) continue;

		ctx.save();

		// 1) Wide glow channel — the F1 "danger zone" highlight
		ctx.beginPath();
		ctx.moveTo(trackX[iStart] * w, (1 - trackY[iStart]) * h);
		for (let i = iStart + 1; i <= iEnd; i++) {
			ctx.lineTo(trackX[i] * w, (1 - trackY[i]) * h);
		}
		ctx.strokeStyle = cfg.glow;
		ctx.lineWidth = 28 * pulse;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.globalAlpha = pulse * 0.7;
		ctx.shadowColor = cfg.fill;
		ctx.shadowBlur = 20;
		ctx.stroke();

		// 2) Solid coloured overlay — narrower, full opacity
		ctx.globalAlpha = 0.85;
		ctx.shadowBlur = 0;
		ctx.strokeStyle = cfg.fill;
		ctx.lineWidth = 16;
		ctx.stroke();

		// 3) Bright core line
		ctx.strokeStyle = '#fff';
		ctx.lineWidth = 2;
		ctx.globalAlpha = 0.25 * pulse;
		ctx.stroke();

		ctx.restore();

		// Label pill near the midpoint of the flagged section
		const midIdx = Math.floor((iStart + iEnd) / 2);
		const lx = trackX[midIdx] * w;
		const ly = (1 - trackY[midIdx]) * h;

		ctx.save();
		ctx.font = 'bold 10px Inter, system-ui, sans-serif';
		const labelText = flag.sector ? `${cfg.label}  S${flag.sector}` : cfg.label;
		const tw = ctx.measureText(labelText).width;
		const pillW = tw + 16;
		const pillH = 18;
		const px = lx - pillW / 2;
		const py = ly - 32 - pillH;

		// Pill background
		ctx.fillStyle = cfg.fill;
		ctx.shadowColor = cfg.fill;
		ctx.shadowBlur = 12;
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(px, py, pillW, pillH, 4);
		else ctx.rect(px, py, pillW, pillH);
		ctx.fill();

		// Border
		ctx.shadowBlur = 0;
		ctx.strokeStyle = cfg.border;
		ctx.lineWidth = 1;
		ctx.stroke();

		// Text
		ctx.fillStyle = cfg.text;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(labelText, lx, py + pillH / 2);
		ctx.restore();
	}
}

/**
 * Draw DNF markers on the track where drivers retired.
 * Shows a small X with the driver abbreviation.
 */
const INCIDENT_LABEL = {
	retired: 'RETIRED',
	retired_pits: 'OUT IN PITS',
	stopped: 'STOPPED',
};

function truncateText(ctx, text, maxWidth) {
	if (ctx.measureText(text).width <= maxWidth) return text;
	let out = text;
	while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
		out = out.slice(0, -1);
	}
	return `${out}…`;
}

/** Broadcast-style card next to an incident marker. */
function drawIncidentCallout(ctx, cw, ch, { inc, px, py, info, t }) {
	const W = 206;
	const H = 64;
	const stopped = inc.kind === 'stopped';
	const accent = stopped ? '#f59e0b' : '#ef4444';

	// Open towards the middle of the map, away from the side panels
	let bx = px > cw * 0.55 ? px - 24 - W : px + 24;
	let by = py - H - 20;
	if (bx + W > cw - 8) bx = px - 24 - W;
	if (by < 8) by = py + 20;
	bx = Math.max(8, Math.min(cw - W - 8, bx));
	by = Math.max(8, Math.min(ch - H - 8, by));

	ctx.save();
	// leader line
	const anchorX = bx > px ? bx : bx + W;
	const anchorY = Math.max(by + 8, Math.min(by + H - 8, py));
	ctx.strokeStyle = accent;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(px, py);
	ctx.lineTo(anchorX, anchorY);
	ctx.stroke();

	// card
	ctx.shadowColor = 'rgba(0,0,0,0.6)';
	ctx.shadowBlur = 16;
	ctx.beginPath();
	if (ctx.roundRect) ctx.roundRect(bx, by, W, H, 4);
	else ctx.rect(bx, by, W, H);
	ctx.fillStyle = 'rgba(8, 8, 10, 0.94)';
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = 'rgba(255,255,255,0.12)';
	ctx.lineWidth = 1;
	ctx.stroke();

	// team colour bar
	ctx.fillStyle = info.color || '#888';
	ctx.fillRect(bx, by, 4, H);

	// status tag + lap
	ctx.font = '900 9px Inter, system-ui, sans-serif';
	ctx.textBaseline = 'middle';
	const tag = INCIDENT_LABEL[inc.kind] || 'INCIDENT';
	const tagW = ctx.measureText(tag).width + 10;
	ctx.fillStyle = accent;
	ctx.fillRect(bx + 12, by + 8, tagW, 14);
	ctx.fillStyle = stopped ? '#000' : '#fff';
	ctx.textAlign = 'left';
	ctx.fillText(tag, bx + 17, by + 15.5);
	ctx.fillStyle = '#9ca3af';
	ctx.textAlign = 'right';
	ctx.fillText(`LAP ${inc.lap}`, bx + W - 10, by + 15.5);

	// driver name + position
	ctx.font = '900 14px Inter, system-ui, sans-serif';
	ctx.fillStyle = '#fff';
	ctx.textAlign = 'left';
	const posText = inc.position ? `P${inc.position}` : '';
	ctx.fillText(
		truncateText(ctx, surname(info.full_name, inc.abbr), W - 70),
		bx + 12,
		by + 34
	);
	if (posText) {
		ctx.font = '800 11px Inter, system-ui, sans-serif';
		ctx.fillStyle = '#d1d5db';
		ctx.textAlign = 'right';
		ctx.fillText(`RAN ${posText}`, bx + W - 10, by + 34);
	}

	// detail line
	const detail =
		stopped ?
			[
				`Stationary ${Math.max(0, Math.round(Math.min(t, inc.end) - inc.start))}s`,
				flagText(inc.flag),
			]
		:	[inc.reason, flagText(inc.flag), info.team];
	ctx.font = '600 10px Inter, system-ui, sans-serif';
	ctx.fillStyle = '#9ca3af';
	ctx.textAlign = 'left';
	ctx.fillText(
		truncateText(ctx, detail.filter(Boolean).join(' · '), W - 22),
		bx + 12,
		by + 52
	);
	ctx.restore();
}

/**
 * Where cars retired or stopped. Small markers always; a pulsing ring and a
 * card for the selected driver and for a few seconds after it happens.
 * Draws in canvas pixels and returns click targets.
 */
function drawIncidents(ctx, cw, ch, view, incidents, t, selectedDriver, drivers) {
	const hits = [];
	const callouts = [];
	const now = performance.now();

	for (const inc of visibleIncidents(incidents, t)) {
		const px = inc.x * view.size + view.ox;
		const py = (1 - inc.y) * view.size + view.oy;
		const info = drivers?.[inc.abbr] || {};
		const isSel = selectedDriver === inc.abbr;
		const fresh = t - inc.start < FRESH_SEC;
		const stopped = inc.kind === 'stopped';
		const accent = stopped ? '#f59e0b' : '#ef4444';
		const baseAlpha = selectedDriver && !isSel ? 0.35 : 1;

		ctx.save();
		if (isSel || fresh || stopped) {
			const phase = (now % 1400) / 1400;
			ctx.globalAlpha = baseAlpha * (1 - phase) * 0.9;
			ctx.strokeStyle = accent;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(px, py, 10 + phase * 18, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.globalAlpha = baseAlpha;

		if (stopped) {
			// the car itself is still drawn: ring it
			ctx.strokeStyle = accent;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(px, py, 11, 0, Math.PI * 2);
			ctx.stroke();
		} else {
			const r = isSel ? 9 : 7;
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fillStyle = '#0a0a0c';
			ctx.fill();
			ctx.strokeStyle = info.color || '#888';
			ctx.lineWidth = 2;
			ctx.stroke();

			const s = r * 0.45;
			ctx.strokeStyle = accent;
			ctx.lineWidth = 2;
			ctx.lineCap = 'round';
			ctx.beginPath();
			ctx.moveTo(px - s, py - s);
			ctx.lineTo(px + s, py + s);
			ctx.moveTo(px + s, py - s);
			ctx.lineTo(px - s, py + s);
			ctx.stroke();

			if (!isSel && !fresh) {
				ctx.font = '800 9px Inter, system-ui, sans-serif';
				ctx.fillStyle = 'rgba(248, 113, 113, 0.9)';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'top';
				ctx.fillText(inc.abbr, px, py + r + 3);
			}
		}
		ctx.restore();

		hits.push({ abbr: inc.abbr, px, py, r: 14 });
		if (isSel || fresh) callouts.push({ inc, px, py, info, t });
	}

	for (const callout of callouts) drawIncidentCallout(ctx, cw, ch, callout);
	return hits;
}

/* ================================================================== */
/*  Canvas drawing helpers                                              */
/* ================================================================== */

/**
 * Fit the track outline into the free part of the canvas, keeping its real
 * shape. Returns a square drawing size and an offset: the draw helpers map
 * normalised x/y onto that square, the canvas is translated by the offset.
 */
function fitTrackView(trackX, trackY, cw, ch, insets) {
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	for (let i = 0; i < trackX.length; i++) {
		if (trackX[i] < minX) minX = trackX[i];
		if (trackX[i] > maxX) maxX = trackX[i];
		if (trackY[i] < minY) minY = trackY[i];
		if (trackY[i] > maxY) maxY = trackY[i];
	}
	if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
		return { size: Math.min(cw, ch), ox: 0, oy: 0 };
	}
	const wide = cw >= 760;
	const left = wide ? insets.left : 16;
	const right = wide ? insets.right : 16;
	const top = insets.top;
	const bottom = insets.bottom;
	const availW = Math.max(80, cw - left - right);
	const availH = Math.max(80, ch - top - bottom);
	const spanX = Math.max(1e-6, maxX - minX);
	const spanY = Math.max(1e-6, maxY - minY);
	const size = Math.min(availW / spanX, availH / spanY);
	return {
		size,
		ox: left + (availW - spanX * size) / 2 - minX * size,
		oy: top + (availH - spanY * size) / 2 - (1 - maxY) * size,
	};
}

/** True for light hex colours (e.g. a white team colour) that need dark text. */
function isLightColor(hex) {
	const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
	if (!m) return false;
	const n = parseInt(m[1], 16);
	const r = (n >> 16) & 255;
	const g = (n >> 8) & 255;
	const b = n & 255;
	return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}

function drawTrack(ctx, w, h, trackX, trackY) {
	if (trackX.length < 2) return;

	ctx.beginPath();
	ctx.moveTo(trackX[0] * w, (1 - trackY[0]) * h);
	for (let i = 1; i < trackX.length; i++)
		ctx.lineTo(trackX[i] * w, (1 - trackY[i]) * h);
	ctx.closePath();

	ctx.strokeStyle = '#1a1a1a';
	ctx.lineWidth = 18;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.stroke();

	ctx.strokeStyle = '#2a2a2a';
	ctx.lineWidth = 14;
	ctx.stroke();

	ctx.strokeStyle = 'rgba(255,255,255,0.06)';
	ctx.lineWidth = 1;
	ctx.setLineDash([6, 8]);
	ctx.stroke();
	ctx.setLineDash([]);

	// Start / finish line
	const sx = trackX[0] * w;
	const sy = (1 - trackY[0]) * h;
	ctx.save();
	ctx.fillStyle = '#dc2626';
	ctx.shadowColor = '#dc2626';
	ctx.shadowBlur = 10;
	ctx.fillRect(sx - 2, sy - 16, 4, 32);
	ctx.restore();
}

function drawLeaderCrownBadge(ctx, px, py, dotR, canvasWidth) {
	const placeOnRight = px < canvasWidth - 34;
	const badgeX = placeOnRight ? px + dotR + 14 : px - dotR - 14;
	const badgeY = py;

	ctx.save();
	ctx.beginPath();
	ctx.arc(badgeX, badgeY, 9, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(5, 5, 5, 0.86)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
	ctx.lineWidth = 1.25;
	ctx.stroke();

	ctx.translate(badgeX, badgeY + 0.5);
	ctx.beginPath();
	ctx.moveTo(-5.5, 3.5);
	ctx.lineTo(-4.5, -2.5);
	ctx.lineTo(-1.5, 0.2);
	ctx.lineTo(0, -4.5);
	ctx.lineTo(1.5, 0.2);
	ctx.lineTo(4.5, -2.5);
	ctx.lineTo(5.5, 3.5);
	ctx.closePath();
	ctx.fillStyle = '#fbbf24';
	ctx.shadowColor = '#fbbf24';
	ctx.shadowBlur = 10;
	ctx.fill();

	ctx.beginPath();
	ctx.moveTo(-5.8, 4.3);
	ctx.lineTo(5.8, 4.3);
	ctx.strokeStyle = '#f59e0b';
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.restore();
}

function drawDrivers(
	ctx,
	w,
	h,
	data,
	t,
	selectedDriver,
	currentBoard,
	driverImages,
	showLeaderCrown,
	activeBattle
) {
	const sr = data.info.sample_rate || 1;
	const drivers = data.drivers;
	const positions = data.positions;

	const posMap = {};
	if (currentBoard) for (const e of currentBoard) posMap[e.abbr] = e;
	const leaderAbbr = currentBoard?.[0]?.abbr;

	const hasSelection = !!selectedDriver;
	const battleDriverSet = new Set(activeBattle?.drivers || []);
	const renderedCoords = {};

	const ordered = Object.keys(drivers)
		.slice()
		.sort((a, b) => {
			if (a === selectedDriver) return 1;
			if (b === selectedDriver) return -1;
			if (a === leaderAbbr) return 1;
			if (b === leaderAbbr) return -1;
			return 0;
		});

	for (const abbr of ordered) {
		const info = drivers[abbr];
		const pos = positions[abbr];
		if (!pos?.x || pos.x.length < 2) continue;

		// Skip DNS drivers entirely
		if (info.status === 'DNS') continue;

		const idx = t * sr;
		// The last sample is the end of the race: cars stay where they are then
		const i = Math.min(Math.floor(idx), pos.x.length - 2);
		const frac = Math.min(idx - i, 1);

		// Check if this driver has retired
		const retiredAt = getRetirementTime(info, data.lap_starts);
		const isRetired = retiredAt != null && t > retiredAt;
		if (isRetired) continue; // DNF drivers hidden after retirement (marked by X)

		const px = (pos.x[i] + (pos.x[i + 1] - pos.x[i]) * frac) * w;
		const py = (1 - (pos.y[i] + (pos.y[i + 1] - pos.y[i]) * frac)) * h;
		const color = info.color || '#ffffff';

		const isLeader = abbr === leaderAbbr;
		const isSelected = abbr === selectedDriver;
		const dimmed = hasSelection && !isSelected;
		const isBattleDriver = battleDriverSet.has(abbr);

		const dotR =
			isSelected ? 8
			: isBattleDriver ? 7
			: isLeader ? 7
			: 5;
		const glowBlur =
			isSelected ? 24
			: isBattleDriver ? 18
			: isLeader ? 16
			: 10;

		ctx.save();
		// Cars on their slowing-down lap step back from those still racing
		ctx.globalAlpha =
			posMap[abbr]?.finished && !isSelected ? 0.55
			: dimmed ? 0.72
			: 1.0;

		// Leader gold outer ring
		if (isLeader) {
			ctx.save();
			ctx.shadowColor = '#fbbf24';
			ctx.shadowBlur = 18;
			ctx.beginPath();
			ctx.arc(px, py, dotR + 4, 0, Math.PI * 2);
			ctx.strokeStyle = '#fbbf24';
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.restore();
		}

		// Glow + dot
		ctx.save();
		ctx.shadowColor = color;
		ctx.shadowBlur = glowBlur;
		ctx.beginPath();
		ctx.arc(px, py, dotR, 0, Math.PI * 2);
		ctx.fillStyle = color;
		ctx.fill();
		ctx.restore();

		// White border
		ctx.beginPath();
		ctx.arc(px, py, dotR, 0, Math.PI * 2);
		ctx.strokeStyle = isSelected ? '#fff' : 'rgba(255,255,255,0.5)';
		ctx.lineWidth = isSelected ? 2.5 : 1.5;
		ctx.stroke();

		if (isBattleDriver) {
			const pulse = 0.8 + Math.sin(t * 8) * 0.18;
			ctx.save();
			ctx.beginPath();
			ctx.arc(px, py, dotR + 5 + pulse, 0, Math.PI * 2);
			ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
			ctx.lineWidth = 2;
			ctx.shadowColor = 'rgba(251, 113, 133, 0.75)';
			ctx.shadowBlur = 16;
			ctx.stroke();
			ctx.restore();
		}

		// Selected driver: circular headshot above marker
		let headshotDrawn = false;
		if (isSelected) {
			const img = driverImages?.[abbr];
			if (img?.complete && img.naturalWidth > 0) {
				headshotDrawn = true;
				const imgR = 15;
				const imgCx = px;
				const imgCy = py - dotR - imgR - 8;

				ctx.save();
				ctx.beginPath();
				ctx.arc(imgCx, imgCy, imgR + 2, 0, Math.PI * 2);
				ctx.fillStyle = color;
				ctx.shadowColor = color;
				ctx.shadowBlur = 14;
				ctx.fill();
				ctx.restore();

				ctx.save();
				ctx.beginPath();
				ctx.arc(imgCx, imgCy, imgR, 0, Math.PI * 2);
				ctx.clip();
				ctx.drawImage(img, imgCx - imgR, imgCy - imgR, imgR * 2, imgR * 2);
				ctx.restore();

				ctx.beginPath();
				ctx.arc(imgCx, imgCy, imgR + 1, 0, Math.PI * 2);
				ctx.strokeStyle = color;
				ctx.lineWidth = 2;
				ctx.stroke();
			}
		}

		// F1-style label pill
		const pe = posMap[abbr];
		const posLabel = pe ? `P${pe.position} ${abbr}` : abbr;

		ctx.font = `bold ${isSelected ? 10 : 9}px Inter, system-ui, sans-serif`;
		const tw = ctx.measureText(posLabel).width;
		const pillW = tw + 12;
		const pillH = isSelected ? 17 : 15;
		const pillX = px - pillW / 2;

		const pillY =
			headshotDrawn ?
				py - dotR - 15 * 2 - 8 - pillH - 6
			:	py - dotR - pillH - 6;

		const pillColor = isLeader ? '#fbbf24' : color;
		ctx.fillStyle = pillColor;
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(pillX, pillY, pillW, pillH, 3);
		else ctx.rect(pillX, pillY, pillW, pillH);
		ctx.fill();

		ctx.strokeStyle = 'rgba(0,0,0,0.3)';
		ctx.lineWidth = 0.5;
		ctx.stroke();

		ctx.fillStyle = isLeader || isLightColor(pillColor) ? '#000' : '#fff';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(posLabel, px, pillY + pillH / 2);

		if (isLeader && showLeaderCrown) {
			drawLeaderCrownBadge(ctx, px, py, dotR, w);
		}

		renderedCoords[abbr] = { px, py };

		ctx.restore(); // globalAlpha
	}

	if (activeBattle) {
		const chain = (activeBattle.drivers || [])
			.map((abbr) => renderedCoords[abbr])
			.filter(Boolean);
		if (chain.length >= 2) {
			const midX = chain.reduce((sum, c) => sum + c.px, 0) / chain.length;
			const midY = Math.min(...chain.map((c) => c.py)) - 22;
			const label = `BATTLE P${activeBattle.position}`;

			ctx.save();
			ctx.beginPath();
			ctx.moveTo(chain[0].px, chain[0].py);
			for (const c of chain.slice(1)) ctx.lineTo(c.px, c.py);
			ctx.strokeStyle = 'rgba(251, 113, 133, 0.8)';
			ctx.lineWidth = 2;
			ctx.setLineDash([6, 5]);
			ctx.shadowColor = 'rgba(251, 113, 133, 0.7)';
			ctx.shadowBlur = 14;
			ctx.stroke();
			ctx.setLineDash([]);

			ctx.font = 'bold 10px Inter, system-ui, sans-serif';
			const labelWidth = ctx.measureText(label).width + 16;
			const labelX = Math.max(
				8,
				Math.min(w - labelWidth - 8, midX - labelWidth / 2)
			);
			const labelY = Math.max(10, midY);

			ctx.beginPath();
			if (ctx.roundRect) ctx.roundRect(labelX, labelY, labelWidth, 18, 6);
			else ctx.rect(labelX, labelY, labelWidth, 18);
			ctx.fillStyle = 'rgba(10, 10, 12, 0.9)';
			ctx.fill();
			ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
			ctx.lineWidth = 1.2;
			ctx.stroke();

			ctx.fillStyle = '#fda4af';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(label, labelX + labelWidth / 2, labelY + 9);
			ctx.restore();
		}
	}

	return renderedCoords;
}

/* ================================================================== */
/*  Page Component                                                      */
/* ================================================================== */

const SPEEDS = [1, 2, 5, 10, 20, 50];

export default function TrackPage() {
	const searchParams = useSearchParams();
	const initialDeepLinkYear = Number(searchParams.get('year'));
	const initialDeepLinkRound = Number(searchParams.get('round'));
	const hasInitialDeepLink =
		Number.isInteger(initialDeepLinkYear) &&
		initialDeepLinkYear >= 2018 &&
		Number.isInteger(initialDeepLinkRound) &&
		initialDeepLinkRound > 0;
	const defaultSelectedYear =
		hasInitialDeepLink ?
			String(initialDeepLinkYear)
		:	String(Math.min(new Date().getFullYear(), 2026));

	const { token, isAuthenticated } = useAuth();

	/* ── Selection state ── */
	const [selectedYear, setSelectedYear] = useState(defaultSelectedYear);
	const [schedule, setSchedule] = useState([]);
	const [isLoadingSchedule, setIsLoadingSchedule] = useState(
		Boolean(defaultSelectedYear)
	);
	const [scheduleError, setScheduleError] = useState('');
	const [scheduleRequestKey, setScheduleRequestKey] = useState(0);

	const [selectedRace, setSelectedRace] = useState(null);

	/* ── Visualization state ── */
	const [sessionData, setSessionData] = useState(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [speed, setSpeed] = useState(5);
	const [displayTime, setDisplayTime] = useState(0);
	const [selectedDriver, setSelectedDriver] = useState(null);
	const [lapInput, setLapInput] = useState('');
	const [genStatus, setGenStatus] = useState(null);
	const [controlsVisible, setControlsVisible] = useState(true);
	const [showTimingTower, setShowTimingTower] = useState(true);
	const [showRaceInsights, setShowRaceInsights] = useState(true);
	const [isReplayFullscreen, setIsReplayFullscreen] = useState(false);
	const [overtakeMeta, setOvertakeMeta] = useState(null);
	const [overtakeAttacker, setOvertakeAttacker] = useState('');
	const [overtakeTarget, setOvertakeTarget] = useState('');
	const [openDriverPicker, setOpenDriverPicker] = useState(null);
	const [showBattleHUD, setShowBattleHUD] = useState(true);
	const [battleHUDPos, setBattleHUDPos] = useState({ x: 1, y: 2 }); // % of the stage, top-left corner of the tower
	const [gapMode, setGapMode] = useState('interval');
	const [battleState, setBattleState] = useState({
		trains: [],
		links: new Set(),
		history: {},
		lastSecond: null,
		board: null,
		neutralised: false,
	});
	const [selectedBattleDrivers, setSelectedBattleDrivers] = useState(null);
	const [isDraggingHUD, setIsDraggingHUD] = useState(false);
	const dragHUDOffset = useRef({ x: 0, y: 0, w: 0, h: 0 });
	const stageRef = useRef(null);
	const towerLayoutRef = useRef({ show: true, x: 1, feed: true });

	/* ── refs ── */
	const canvasRef = useRef(null);
	const replayShellRef = useRef(null);
	const controlsTimerRef = useRef(null);
	const animRef = useRef(null);
	const timeRef = useRef(0);
	const playRef = useRef(false);
	const deepLinkSelectionRef = useRef(
		hasInitialDeepLink ?
			{ year: initialDeepLinkYear, round: initialDeepLinkRound }
		:	null
	);
	const speedRef = useRef(5);
	const dataRef = useRef(null);
	const lastUiRef = useRef(0);
	const driverImagesRef = useRef({});
	const racePositionsRef = useRef(null);
	const selectedDriverRef = useRef(null);
	const boardRef = useRef(null);
	const incidentsRef = useRef([]);
	const hitTargetsRef = useRef([]);
	const activeFlagsRef = useRef([]);
	const activeBattleRef = useRef(null);

	const resetRaceViewState = useCallback(() => {
		setSessionData(null);
		setSelectedDriver(null);
		setGenStatus(null);
		setOvertakeAttacker('');
		setOvertakeTarget('');
		setOpenDriverPicker(null);
		setIsPlaying(false);
		timeRef.current = 0;
		setDisplayTime(0);
	}, []);

	const selectRace = useCallback(
		(raceSelection) => {
			if (!raceSelection?.year || !raceSelection?.round) return;
			resetRaceViewState();
			setSelectedRace({
				year: Number(raceSelection.year),
				round: Number(raceSelection.round),
			});
		},
		[resetRaceViewState]
	);

	const handleYearChange = useCallback(
		(nextYear, { forceReload = false } = {}) => {
			setSchedule([]);
			setScheduleError('');
			setSelectedRace(null);
			resetRaceViewState();

			if (!nextYear) {
				setIsLoadingSchedule(false);
				setSelectedYear('');
				return;
			}

			if (nextYear === selectedYear) {
				if (forceReload) {
					setIsLoadingSchedule(true);
					setScheduleRequestKey((prev) => prev + 1);
				} else {
					setIsLoadingSchedule(false);
				}
				return;
			}

			setIsLoadingSchedule(true);
			setSelectedYear(nextYear);
		},
		[resetRaceViewState, selectedYear]
	);

	/* sync refs */
	useEffect(() => {
		playRef.current = isPlaying;
		if (!isPlaying) {
			const frameId = window.requestAnimationFrame(() => {
				setControlsVisible(true);
			});
			return () => window.cancelAnimationFrame(frameId);
		}
	}, [isPlaying]);
	useEffect(() => {
		speedRef.current = speed;
	}, [speed]);
	useEffect(() => {
		dataRef.current = sessionData;
	}, [sessionData]);
	useEffect(() => {
		selectedDriverRef.current = selectedDriver;
	}, [selectedDriver]);
	useEffect(() => {
		const handleFullscreenChange = () => {
			setIsReplayFullscreen(
				document.fullscreenElement === replayShellRef.current
			);
		};
		document.addEventListener('fullscreenchange', handleFullscreenChange);
		return () =>
			document.removeEventListener('fullscreenchange', handleFullscreenChange);
	}, []);

	/* ── Pre-compute race positions ── */
	const finishAt = useMemo(() => finishSeconds(sessionData), [sessionData]);
	const racePositions = useMemo(() => {
		if (!sessionData) return null;
		return precomputeRacePositions(sessionData, finishAt);
	}, [finishAt, sessionData]);

	/* ── Retirements and stopped cars, with the place they were running ── */
	const incidents = useMemo(() => {
		if (!sessionData) return [];
		return buildIncidents(sessionData, {
			retirementTime: getRetirementTime,
			lapAt: currentLap,
		}).map((inc) => {
			const board =
				racePositions?.[
					getTimingSampleIndex(inc.start - 3, (racePositions?.length || 1) - 1)
				];
			return {
				...inc,
				position: board?.find((entry) => entry.abbr === inc.abbr)?.position ?? null,
			};
		});
	}, [racePositions, sessionData]);
	useEffect(() => {
		incidentsRef.current = incidents;
	}, [incidents]);

	useEffect(() => {
		racePositionsRef.current = racePositions;
	}, [racePositions]);

	const playbackSecond = useMemo(
		() =>
			getTimingSampleIndex(
				displayTime,
				Math.max(0, Math.round(sessionData?.info?.duration_sec || 0))
			),
		[displayTime, sessionData]
	);

	const currentBoard = useMemo(() => {
		if (!sessionData || !racePositions?.length) return null;
		const boardIndex = getTimingSampleIndex(
			playbackSecond,
			racePositions.length - 1
		);
		return racePositions[boardIndex] || null;
	}, [playbackSecond, racePositions, sessionData]);

	const activeFlags = useMemo(() => {
		if (!sessionData) return [];
		return getActiveFlags(sessionData.flags, playbackSecond);
	}, [playbackSecond, sessionData]);

	useEffect(() => {
		boardRef.current = currentBoard;
		activeFlagsRef.current = activeFlags;
	}, [activeFlags, currentBoard]);

	/* ── Pre-compute race insights/events ── */
	const raceInsights = useMemo(() => {
		if (!sessionData) return [];
		const base = precomputeRaceInsights(sessionData, racePositions, finishAt).filter(
			(evt) =>
				!(
					evt.type === 'retirement' &&
					sessionData.drivers?.[evt.abbr]?.status === 'DNF'
				)
		);
		return [...base, ...incidentFeedEvents(incidents, sessionData.drivers)].sort(
			(a, b) => (a.time_sec ?? 0) - (b.time_sec ?? 0)
		);
	}, [finishAt, incidents, racePositions, sessionData]);

	/* ── Current weather at playback time ── */
	const currentWeather = useMemo(() => {
		if (!sessionData?.weather || sessionData.weather.length === 0) return null;
		const w = sessionData.weather;
		let best = w[0];
		for (let i = 1; i < w.length; i++) {
			if (w[i].time_sec <= displayTime) best = w[i];
			else break;
		}
		return best;
	}, [sessionData, displayTime]);

	/* ── Insights visible up to current time ── */
	const visibleInsights = useMemo(() => {
		if (!raceInsights) return [];
		return raceInsights.filter((e) => e.time_sec <= displayTime);
	}, [raceInsights, displayTime]);

	/* ── Pre-load headshot images ── */
	useEffect(() => {
		if (!sessionData) return;
		const imgs = {};
		for (const abbr of Object.keys(sessionData.drivers)) {
			const img = new window.Image();
			img.crossOrigin = 'anonymous';
			img.src = `/images/drivers/${abbr}.png`;
			imgs[abbr] = img;
		}
		driverImagesRef.current = imgs;
	}, [sessionData]);

	useEffect(() => {
		if (!sessionData) return;
		const controller = new AbortController();

		getOvertakeModelMetadata({ signal: controller.signal })
			.then((meta) => {
				if (!controller.signal.aborted) {
					setOvertakeMeta(meta);
				}
			})
			.catch((err) => {
				if (err.name === 'AbortError' || err.name === 'CanceledError') return;
				console.error(err);
				setOvertakeMeta(null);
			});

		return () => controller.abort();
	}, [sessionData]);

	/* ── Fetch schedule when year changes ── */
	useEffect(() => {
		if (!selectedYear) return;

		const controller = new AbortController();

		getYearSchedule(parseInt(selectedYear), { signal: controller.signal })
			.then((list) => {
				if (!controller.signal.aborted) {
					setSchedule(list || []);
				}
			})
			.catch((err) => {
				if (err.name === 'AbortError' || err.name === 'CanceledError') return;
				console.error('Schedule fetch error:', err);
				setScheduleError(err.message || 'Failed to load season schedule.');
			})
			.finally(() => {
				if (!controller.signal.aborted) {
					setIsLoadingSchedule(false);
				}
			});

		return () => {
			controller.abort();
		};
	}, [selectedYear, scheduleRequestKey]);

	useEffect(() => {
		const deepLink = deepLinkSelectionRef.current;
		if (!deepLink) return;
		if (Number(selectedYear) !== deepLink.year) return;

		const race = schedule.find((item) => item.round === deepLink.round);
		if (!race) return;

		selectRace({ year: deepLink.year, round: deepLink.round });
		deepLinkSelectionRef.current = null;
	}, [schedule, selectRace, selectedYear]);

	/* ── Fetch session data when a race is selected ── */
	useEffect(() => {
		if (!selectedRace) return;
		const { year, round } = selectedRace;
		const controller = new AbortController();

		getSessionData(year, round, {
			signal: controller.signal,
			onStatus: (s) => setGenStatus(s),
		})
			.then((d) => {
				if (!controller.signal.aborted) {
					setSessionData(d);
					setGenStatus(null);
					// Mark this race as cached in the schedule
					setSchedule((prev) =>
						prev.map((r) =>
							r.year === year && r.round === round ?
								{ ...r, has_data: true, status: 'ready' }
							:	r
						)
					);

					if (isAuthenticated && token) {
						logActivity(token, {
							activity_type: 'Simulation',
							title: `Track Visualizer: Round ${round}`,
							subtitle: `${year} · ${d.circuit_info?.name || 'Grand Prix'}`,
							image_url: '/images/cars/2026mclarencarright.png',
							color_hex: getTeamColor('mclaren'),
							reference_url: `/track?year=${year}&round=${round}`,
						}).catch(console.error);
					}
				}
			})
			.catch((err) => {
				if (err.name === 'AbortError' || err.name === 'CanceledError') return;
				if (err?.response?.status === 401 || err?.response?.status === 403) {
					setGenStatus({
						status: 'error',
						message: 'Please sign in to load this track session.',
					});
					return;
				}
				console.error(err);
				setGenStatus({ status: 'error', message: err.message });
			});

		return () => {
			controller.abort();
		};
	}, [selectedRace, isAuthenticated, token]);

	/* ── Canvas animation loop ── */
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || !sessionData) return;

		const ctx = canvas.getContext('2d');
		let prevTs = null;

		const frame = (ts) => {
			if (prevTs === null) prevTs = ts;
			const delta = (ts - prevTs) / 1000;
			prevTs = ts;

			const d = dataRef.current;
			if (!d) {
				animRef.current = requestAnimationFrame(frame);
				return;
			}

			if (playRef.current) {
				timeRef.current += delta * speedRef.current;
				if (timeRef.current >= d.info.duration_sec) {
					timeRef.current = d.info.duration_sec;
					setIsPlaying(false);
				}
			}

			const now = performance.now();
			if (now - lastUiRef.current > 250) {
				lastUiRef.current = now;
				setDisplayTime(timeRef.current);
			}

			const dpr = window.devicePixelRatio || 1;
			const cw = canvas.clientWidth;
			const ch = canvas.clientHeight;
			if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
				canvas.width = cw * dpr;
				canvas.height = ch * dpr;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			}

			ctx.clearRect(0, 0, cw, ch);
			ctx.fillStyle = '#0a0a0a';
			ctx.fillRect(0, 0, cw, ch);

			// Leave room for the floating tower, title bar and playback bar
			const tower = towerLayoutRef.current;
			const towerLeft = (tower.x / 100) * cw;
			const insets = { left: 24, right: 24, top: 64, bottom: 104 };
			if (tower.show && tower.x < 50) insets.left = towerLeft + 244 + 24;
			else if (tower.show) insets.right = cw - towerLeft + 24;
			if (tower.feed && cw >= 1100) insets.right = Math.max(insets.right, 288 + 36);
			const view = fitTrackView(d.track.x, d.track.y, cw, ch, insets);
			const vs = view.size;

			ctx.save();
			ctx.translate(view.ox, view.oy);
			drawTrack(ctx, vs, vs, d.track.x, d.track.y);
			drawFlagZones(ctx, vs, vs, d.track.x, d.track.y, activeFlagsRef.current);
			const carCoords = drawDrivers(
				ctx,
				vs,
				vs,
				d,
				timeRef.current,
				selectedDriverRef.current,
				boardRef.current,
				driverImagesRef.current,
				shouldShowLeaderCrown(activeFlagsRef.current),
				activeBattleRef.current
			);
			ctx.restore();

			const incidentHits = drawIncidents(
				ctx,
				cw,
				ch,
				view,
				incidentsRef.current,
				timeRef.current,
				selectedDriverRef.current,
				d.drivers
			);
			hitTargetsRef.current = [
				...Object.entries(carCoords || {}).map(([abbr, c]) => ({
					abbr,
					px: c.px + view.ox,
					py: c.py + view.oy,
					r: 12,
				})),
				...incidentHits,
			];

			animRef.current = requestAnimationFrame(frame);
		};

		animRef.current = requestAnimationFrame(frame);
		return () => {
			if (animRef.current) cancelAnimationFrame(animRef.current);
		};
	}, [sessionData]);

	const seekTo = useCallback((sec) => {
		timeRef.current = sec;
		setDisplayTime(sec);
	}, []);

	const togglePlay = useCallback(() => {
		// Play at the end starts the race again. The slider can stop just short of it.
		if (!playRef.current && timeRef.current >= (dataRef.current?.info?.duration_sec ?? Infinity) - 1) {
			seekTo(0);
		}
		setIsPlaying((p) => !p);
	}, [seekTo]);

	/* ── Keyboard shortcuts ── */
	useEffect(() => {
		const onKey = (e) => {
			if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
			if (e.code === 'Space') {
				e.preventDefault();
				togglePlay();
			}
			if (e.code === 'ArrowRight') {
				timeRef.current = Math.min(
					timeRef.current + 5,
					dataRef.current?.info?.duration_sec ?? Infinity
				);
				setDisplayTime(timeRef.current);
			}
			if (e.code === 'ArrowLeft') {
				timeRef.current = Math.max(0, timeRef.current - 5);
				setDisplayTime(timeRef.current);
			}
			if (e.code === 'Escape') {
				if (selectedDriver) setSelectedDriver(null);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [selectedDriver, togglePlay]);

	/* ── Handlers ── */
	const handleSeek = useCallback((e) => {
		const t = parseFloat(e.target.value);
		timeRef.current = t;
		setDisplayTime(t);
	}, []);

	const handleRestart = useCallback(() => {
		timeRef.current = 0;
		setDisplayTime(0);
		setIsPlaying(true);
	}, []);

	const jumpToLap = useCallback((lap) => {
		const d = dataRef.current;
		if (!d?.lap_starts) return;
		const clamped = Math.max(1, Math.min(lap, d.lap_starts.length - 1));
		seekTo(lapStartSecond(d.lap_starts, clamped));
	}, [seekTo]);

	const handleDriverClick = useCallback((abbr) => {
		setSelectedDriver((prev) => (prev === abbr ? null : abbr));
	}, []);

	/** The car or incident marker under the pointer on the map, if any. */
	const hitTestCanvas = useCallback((e) => {
		const canvas = canvasRef.current;
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		let best = null;
		let bestDist = Infinity;
		for (const target of hitTargetsRef.current) {
			const dist = Math.hypot(target.px - x, target.py - y);
			if (dist <= target.r && dist < bestDist) {
				best = target;
				bestDist = dist;
			}
		}
		return best;
	}, []);

	const handleCanvasClick = useCallback(
		(e) => {
			const hit = hitTestCanvas(e);
			if (hit) handleDriverClick(hit.abbr);
			else setSelectedDriver(null);
		},
		[handleDriverClick, hitTestCanvas]
	);

	const toggleReplayFullscreen = useCallback(async () => {
		const shell = replayShellRef.current;
		if (!shell) return;

		try {
			if (document.fullscreenElement === shell) {
				await document.exitFullscreen();
			} else {
				await shell.requestFullscreen();
			}
			setControlsVisible(true);
		} catch (error) {
			console.error('Unable to toggle fullscreen replay.', error);
		}
	}, []);

	const handleSelectRace = useCallback(
		(race) => {
			if (!race.is_past) return;
			selectRace({ year: race.year, round: race.round });
		},
		[selectRace]
	);

	const handleBackToList = useCallback(() => {
		setSelectedRace(null);
		resetRaceViewState();
	}, [resetRaceViewState]);

	const handleToggleFavorite = useCallback(async (event, race) => {
		event.stopPropagation();
		try {
			const result = await toggleTrackFavorite(race.year, race.round);
			setSchedule((prev) =>
				prev.map((item) =>
					item.year === race.year && item.round === race.round ?
						{ ...item, is_favorite: result.is_favorite }
					:	item
				)
			);
		} catch (error) {
			console.error(error);
		}
	}, []);

	/* ── Draggable HUD logic ── */
	const handleHUDMouseDown = useCallback((e) => {
		if (e.button !== 0) return; // Only left click
		const rect = e.currentTarget.getBoundingClientRect();
		dragHUDOffset.current = {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top,
			w: rect.width,
			h: rect.height,
		};
		setIsDraggingHUD(true);
	}, []);

	useEffect(() => {
		if (!isDraggingHUD) return;

		const handleMouseMove = (e) => {
			const container = stageRef.current;
			if (!container) return;

			const rect = container.getBoundingClientRect();
			const drag = dragHUDOffset.current;
			let x = ((e.clientX - rect.left - drag.x) / rect.width) * 100;
			let y = ((e.clientY - rect.top - drag.y) / rect.height) * 100;

			// Keep the whole tower width and at least its header on the stage
			const maxX = Math.max(0, ((rect.width - drag.w) / rect.width) * 100);
			x = Math.max(0, Math.min(maxX, x));
			y = Math.max(0, Math.min(60, y));

			setBattleHUDPos({ x, y });
		};

		const handleMouseUp = () => setIsDraggingHUD(false);

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
		return () => {
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};
	}, [isDraggingHUD]);

	/* ── Derived values ── */
	const lapNum =
		sessionData ? currentLap(sessionData.lap_starts, playbackSecond) : 0;
	const isPreRaceState = playbackSecond === 0;
	const completedLaps = getCompletedLapCount(lapNum, isPreRaceState);
	const totalLaps = sessionData?.info?.total_laps ?? 0;
	const maxTime = sessionData?.info?.duration_sec ?? 0;
	const driverCount = sessionData ? Object.keys(sessionData.drivers).length : 0;
	const dnfCount =
		sessionData ?
			Object.values(sessionData.drivers).filter(
				(d) => d.status === 'DNF' || d.status === 'DSQ'
			).length
		:	0;
	const dnsCount =
		sessionData ?
			Object.values(sessionData.drivers).filter((d) => d.status === 'DNS')
				.length
		:	0;

	const posMap = useMemo(() => {
		const m = {};
		if (currentBoard) for (const e of currentBoard) m[e.abbr] = e;
		return m;
	}, [currentBoard]);
	const showLeaderCrown = shouldShowLeaderCrown(activeFlags);
	const visibleFastestLap = visibleInsights.findLast((evt) => evt.type === 'fastest_lap');

	/* ── The end of the race ── */
	const finishes = Object.values(finishAt);
	const leaderFinished = finishes.length > 0 && playbackSecond >= Math.min(...finishes);
	const everyoneHome = finishes.length > 0 && playbackSecond >= Math.max(...finishes);
	const result = useMemo(
		() => sessionData && raceResult(sessionData, racePositions?.[racePositions.length - 1]),
		[racePositions, sessionData]
	);
	const [resultClosed, setResultClosed] = useState(false);
	if (resultClosed && !everyoneHome) setResultClosed(false);
	const showResult = everyoneHome && !resultClosed && result?.podium.length > 0;
	const watchLastLap = () => {
		jumpToLap(totalLaps);
		setIsPlaying(true);
	};

	const pitLaneLaps = useMemo(
		() => buildPitLaneLaps(sessionData?.strategy_driver_laps),
		[sessionData]
	);
	const compoundByLap = useMemo(
		() => buildCompoundByLap(sessionData?.strategy_driver_laps),
		[sessionData]
	);
	const battleNeutralised = !isPreRaceState && isNeutralised(activeFlags);
	const battleSecond = Math.floor(playbackSecond);

	// Battles are recomputed whenever the board changes (once per replay
	// second). The previous links give hysteresis and the interval history
	// gives the closing/opening trend; a seek starts both afresh. State is
	// derived during render (React's "adjust state when inputs change").
	if (
		battleState.board !== currentBoard ||
		battleState.neutralised !== battleNeutralised
	) {
		const prev = battleState;
		const seeked =
			prev.lastSecond == null ||
			battleSecond < prev.lastSecond ||
			battleSecond - prev.lastSecond > 10;
		const history = recordIntervals(
			seeked ? {} : prev.history,
			currentBoard,
			battleSecond
		);
		const { trains, links } =
			completedLaps < 1 ?
				{ trains: [], links: new Set() }
			:	detectBattleTrains(currentBoard, {
					lap: lapNum,
					previousLinks: seeked ? new Set() : prev.links,
					pitLaneLaps,
					neutralised: battleNeutralised,
				});
		setBattleState({
			trains,
			links,
			history,
			lastSecond: battleSecond,
			board: currentBoard,
			neutralised: battleNeutralised,
		});
	}

	const battleTrains = battleState.trains;
	// The battle picked with the arrows is followed while cars join or leave
	// it: keep the train sharing the most drivers with the picked one.
	const activeBattleIndex = selectBattleIndex(battleTrains, selectedBattleDrivers);
	const activeBattle = battleTrains[activeBattleIndex] || null;
	const cycleBattle = (step) => {
		if (!battleTrains.length) return;
		const next =
			(activeBattleIndex + step + battleTrains.length) % battleTrains.length;
		setSelectedBattleDrivers(battleTrains[next].drivers);
	};

	useEffect(() => {
		activeBattleRef.current = activeBattle;
	}, [activeBattle]);

	const hasInsights = visibleInsights.length > 0;
	useEffect(() => {
		towerLayoutRef.current = {
			show: showTimingTower,
			x: battleHUDPos.x,
			feed: showRaceInsights && hasInsights,
		};
	}, [battleHUDPos.x, hasInsights, showRaceInsights, showTimingTower]);

	// Pit-lane windows from the pit stop list: [entry, exit] on the race clock
	const pitWindows = useMemo(() => {
		const windows = {};
		for (const stop of sessionData?.pit_stops || []) {
			const start = Number(stop?.time_sec);
			if (!stop?.abbr || !Number.isFinite(start)) continue;
			const duration = Number(stop.duration_sec);
			const end = start + (Number.isFinite(duration) && duration > 0 ? duration : 25);
			(windows[stop.abbr] ||= []).push([start, end]);
		}
		return windows;
	}, [sessionData]);
	const stoppedNow = stoppedDrivers(incidents, playbackSecond);
	const isInPit = (abbr) =>
		(pitWindows[abbr] || []).some(
			([start, end]) => playbackSecond >= start && playbackSecond <= end
		);

	const activeRaceDriverCodes = useMemo(() => {
		const codes = new Set();
		for (const entry of currentBoard || []) {
			if (isRaceOrderEntryActive(entry)) codes.add(entry.abbr);
		}
		return codes;
	}, [currentBoard]);

	const gridDriverOptions = useMemo(() => {
		if (!sessionData?.drivers) return [];
		return Object.entries(sessionData.drivers)
			.map(([abbr, info], index) => ({
				abbr,
				info,
				gridPosition: getDriverSortPosition(info, driverCount + index + 1),
				currentPosition: posMap[abbr]?.position ?? null,
			}))
			.sort((a, b) => a.gridPosition - b.gridPosition);
	}, [driverCount, posMap, sessionData]);

	const activeGridDriverOptions = useMemo(
		() =>
			gridDriverOptions.filter((driver) =>
				activeRaceDriverCodes.has(driver.abbr)
			),
		[activeRaceDriverCodes, gridDriverOptions]
	);

	useEffect(() => {
		if (!overtakeAttacker && !overtakeTarget) return;

		const attackerEntry = currentBoard?.find(
			(entry) => entry.abbr === overtakeAttacker
		);
		const targetEntry = currentBoard?.find(
			(entry) => entry.abbr === overtakeTarget
		);
		const selectionStillValid =
			(!overtakeAttacker || isDriverSelectableForOvertake(attackerEntry)) &&
			(!overtakeTarget || isDriverSelectableForOvertake(targetEntry)) &&
			(!overtakeAttacker ||
				!overtakeTarget ||
				attackerEntry?.position > targetEntry?.position);

		if (!selectionStillValid) {
			queueMicrotask(() => {
				setOvertakeAttacker('');
				setOvertakeTarget('');
			});
		}
	}, [currentBoard, overtakeAttacker, overtakeTarget]);

	const oddsHorizon = overtakeMeta?.horizon_laps || 3;
	const oddsLap = lastCompletedLap(sessionData?.lap_starts, playbackSecond);
	const odds = useOvertakeOdds({
		year: sessionData ? selectedRace?.year : null,
		round: selectedRace?.round,
		lap: oddsLap,
		totalLaps,
		horizon: oddsHorizon,
		timeSec: playbackSecond,
		attacker: overtakeAttacker,
		target: overtakeTarget,
	});
	const selectedOvertakePair = odds.selected;
	const selectedCar = selectedOvertakePair && posMap[selectedOvertakePair.attacker_driver];
	const targetCar = selectedOvertakePair && posMap[selectedOvertakePair.target_driver];

	// Fights on track right now: a car within OPPORTUNITY_GAP of the car directly
	// ahead, both racing. The gap is live; the odds are from the last completed lap.
	const topOvertakePairs = (currentBoard || [])
		.map((car, i) => {
			const ahead = currentBoard[i - 1];
			const pair = ahead && odds.adjacent.get(`${car.abbr}>${ahead.abbr}`);
			return pair && { pair, car, ahead };
		})
		.filter(
			(fight) =>
				fight &&
				isRaceOrderEntryActive(fight.car) &&
				isRaceOrderEntryActive(fight.ahead) &&
				fight.car.gapAhead != null &&
				fight.car.gapAhead <= OPPORTUNITY_GAP &&
				!isInPit(fight.car.abbr) &&
				!isInPit(fight.ahead.abbr)
		)
		.sort((a, b) => b.pair.p_overtake - a.pair.p_overtake)
		.slice(0, 8);
	const overtakeChance = (ahead, behind) => odds.adjacent.get(`${behind}>${ahead}`) || null;

	const isVisualizing = !!selectedRace;

	/* ============================= RENDER ============================= */
	return (
		<div className="min-h-screen bg-black text-white pt-24 px-6 md:px-16 lg:px-20 bg-[url('/images/FormulaHub-BG.png')] bg-cover bg-fixed bg-center">
			<div className="fixed inset-0 bg-linear-to-b from-black/90 via-black/80 to-black/90 z-0" />

			<div className="relative z-10 max-w-[1600px] mx-auto pb-12">
				{/* ────── Header ────── */}
				<div
					className={`flex flex-col md:flex-row justify-between items-center gap-4 backdrop-blur-2xl bg-linear-to-r from-red-300/10 to-black/10 border border-white/10 rounded-xl w-full ${
						isVisualizing ? 'mb-3 px-4 py-2' : 'mb-10 px-6 py-4'
					}`}
				>
					<div className="flex items-center gap-4 animate-fade-in">
						<div>
							<h1
								className={`font-bold uppercase tracking-wider leading-none ${isVisualizing ? 'text-xl' : 'text-3xl'}`}
							>
								Live Track
							</h1>
							{!isVisualizing && (
								<p className="mt-1 text-sm text-gray-400">
									Replay any race with live timing, battles and incidents
								</p>
							)}
						</div>
					</div>

					<div className="flex items-center gap-3">
						{isVisualizing && (
							<button
								onClick={handleBackToList}
								className="flex items-center gap-2 rounded-md border border-white/12 bg-black/40 px-4 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
							>
								<FaChevronLeft className="text-[10px]" />
								Back to Races
							</button>
						)}

						<select
							value={selectedYear}
							onChange={(e) => handleYearChange(e.target.value)}
							aria-label="Season"
							className="cursor-pointer rounded-md border border-white/12 bg-black/40 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-white/25 focus:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/30"
						>
							<option
								value=""
								className="bg-[#111] text-white"
							>
								Select Season
							</option>
							{YEAR_OPTIONS.map((y) => (
								<option
									key={y}
									value={y}
									className="bg-[#111] text-white"
								>
									{y} Season
								</option>
							))}
						</select>
					</div>
				</div>

				{/* ────── Content ────── */}
				{!selectedYear ?
					/* ── No year selected ── */
					<div className="flex flex-col items-center justify-center h-[60vh] text-center animate-fade-in">
						<div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
							<FaCalendarAlt className="text-3xl text-gray-400" />
						</div>
						<h2 className="text-xl font-bold text-white mb-2">
							Select a Season
						</h2>
						<p className="text-gray-400 max-w-sm text-sm leading-relaxed">
							Choose a year from the dropdown above to browse race replays with
							full telemetry visualization.
						</p>
					</div>
				: !isVisualizing ?
					/* ── Race list for selected year ── */
					<div className="animate-fade-in">
						<div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
							<div>
								<h2 className="flex items-center gap-3 text-xl font-black uppercase tracking-[0.12em] text-white">
									<span className="h-6 w-1 rounded-full bg-red-600" />
									{selectedYear} Season
								</h2>
								<p className="mt-1.5 text-sm text-gray-400">
									Pick a completed race to open its replay.
								</p>
							</div>
							{!isLoadingSchedule && schedule.length > 0 && (
								<div className="flex flex-wrap items-center gap-2 text-xs">
									<span className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-gray-300">
										<span className="font-bold text-white tabular-nums">
											{schedule.filter((r) => r.is_past).length}
										</span>{' '}
										completed
									</span>
									<span className="flex items-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
										<span className="h-2 w-2 rounded-full bg-emerald-400" />
										<span className="font-bold tabular-nums">
											{schedule.filter((r) => r.has_data).length}
										</span>
										ready to play
									</span>
									<span className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-gray-400">
										<span className="font-bold text-gray-200 tabular-nums">
											{schedule.filter((r) => !r.is_past).length}
										</span>{' '}
										upcoming
									</span>
								</div>
							)}
						</div>

						{isLoadingSchedule ?
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
								{Array.from({ length: 12 }).map((_, i) => (
									<div
										key={i}
										className="flex h-[148px] animate-pulse flex-col justify-between rounded-xl border border-white/8 bg-[#0e0e10] p-5"
									>
										<div className="flex items-start justify-between">
											<div className="h-4 w-16 rounded bg-white/10" />
											<div className="h-5 w-14 rounded bg-white/10" />
										</div>
										<div className="h-5 w-3/4 rounded bg-white/10" />
										<div className="flex justify-between">
											<div className="h-3.5 w-28 rounded bg-white/10" />
											<div className="h-6 w-14 rounded bg-white/10" />
										</div>
									</div>
								))}
							</div>
						: scheduleError ?
							<div className="flex h-64 flex-col items-center justify-center rounded-xl border border-red-500/20 bg-red-500/5 text-center">
								<FaExclamationTriangle className="mb-4 text-3xl text-red-400" />
								<p className="text-sm text-red-200">{scheduleError}</p>
								<button
									onClick={() =>
										handleYearChange(selectedYear, { forceReload: true })
									}
									className="mt-4 rounded-md border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
								>
									Try again
								</button>
							</div>
						: schedule.length === 0 ?
							<div className="flex h-64 flex-col items-center justify-center rounded-xl border border-white/8 bg-[#0e0e10]/80 text-center">
								<FaFlagCheckered className="mb-4 text-3xl text-gray-500" />
								<p className="text-sm text-gray-300">
									No races found for {selectedYear}.
								</p>
							</div>
						:	<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
								{schedule.map((race, raceIdx) => {
									const isPast = race.is_past;
									const hasData = race.has_data;
									const isFavorite = race.is_favorite;
									const cc = getCountryCode(race.country);

									return (
										<div
											key={`${race.year}_${race.round}`}
											role="button"
											tabIndex={isPast ? 0 : -1}
											aria-disabled={!isPast}
											aria-label={`${race.event}, round ${race.round}${
												isPast ?
													hasData ? ', replay ready' : ', generate replay'
												:	', upcoming'
											}`}
											onClick={() => {
												if (isPast) handleSelectRace(race);
											}}
											onKeyDown={(event) => {
												if (!isPast) return;
												if (event.key === 'Enter' || event.key === ' ') {
													event.preventDefault();
													handleSelectRace(race);
												}
											}}
											style={{ animationDelay: `${raceIdx * 25}ms` }}
											className={`animate-fade-in group relative h-[148px] overflow-hidden rounded-xl border bg-[#0e0e10] text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
												isPast ?
													`cursor-pointer border-white/10 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/50 ${
														hasData ? 'hover:border-emerald-400/50' : (
															'hover:border-red-500/50'
														)
													}`
												:	'cursor-default border-white/6 opacity-55'
											}`}
										>
											{/* Flag image — right side, fading into the card */}
											{(cc || race.country === 'United Kingdom') && (
												<div className="pointer-events-none absolute inset-y-0 right-0 w-[55%] overflow-hidden">
													<Image
														src={`/images/flags/${cc || 'gbr'}.png`}
														alt=""
														fill
														sizes="300px"
														className={`object-cover object-center transition-all duration-500 ${
															isPast ?
																'opacity-[0.16] group-hover:scale-105 group-hover:opacity-35'
															:	'opacity-[0.08] grayscale'
														}`}
														onError={(e) => {
															e.target.style.display = 'none';
														}}
													/>
													<div className="absolute inset-0 bg-linear-to-r from-[#0e0e10] via-[#0e0e10]/70 to-transparent" />
												</div>
											)}

											{/* Left accent: green when ready, red on hover otherwise */}
											<div
												className={`absolute inset-y-0 left-0 w-[3px] transition-colors duration-300 ${
													isPast ?
														hasData ? 'bg-emerald-400'
														:	'bg-white/15 group-hover:bg-red-500'
													:	'bg-transparent'
												}`}
											/>

											<div className="relative z-10 flex h-full flex-col justify-between p-5">
												<div>
													<div className="mb-2.5 flex items-center justify-between gap-2">
														<span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">
															<CountryFlag
																country={race.country}
																size={18}
															/>
															Round {race.round}
														</span>
														<span className="flex items-center gap-1.5">
															{hasData ?
																<span className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
																	Ready
																</span>
															: isPast ?
																<span className="rounded-md border border-white/12 bg-white/6 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-200 transition-colors group-hover:border-red-500/40 group-hover:bg-red-500/15 group-hover:text-red-200">
																	Generate
																</span>
															:	<span className="rounded-md border border-dashed border-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
																	Upcoming
																</span>
															}
														</span>
													</div>
													<h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-white">
														{race.event}
													</h3>
												</div>

												<div className="flex items-center justify-between gap-2">
													<div className="flex min-w-0 items-center gap-2 text-xs text-gray-400">
														<FaMapMarkerAlt className="shrink-0 text-[10px] text-gray-500" />
														<span className="truncate">{race.country}</span>
														<span className="text-gray-600">·</span>
														<span className="shrink-0 tabular-nums">{race.date}</span>
													</div>
													{isPast && (
														<button
															type="button"
															onClick={(event) => handleToggleFavorite(event, race)}
															aria-pressed={isFavorite}
															aria-label={
																isFavorite ?
																	`Remove ${race.event} from saved`
																:	`Save ${race.event}`
															}
															className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
																isFavorite ?
																	'border-yellow-400/40 bg-yellow-500/15 text-yellow-200'
																:	'border-white/12 bg-black/40 text-gray-300 hover:border-white/25 hover:text-white'
															}`}
														>
															<FaStar className="text-[10px]" />
															{isFavorite ? 'Saved' : 'Save'}
														</button>
													)}
												</div>
											</div>
										</div>
									);
								})}
							</div>
						}
					</div>
				: genStatus || !sessionData ?
					/* ── Loading / generating state: same frame as the replay stage ── */
					<div className="animate-fade-in">
						<div
							className="relative flex items-center justify-center overflow-hidden rounded-xl border border-white/8 bg-[#0a0a0a]"
							style={{ height: 'clamp(520px, calc(100vh - 176px), 1000px)' }}
						>
							<div className="absolute inset-0 animate-shimmer bg-size-[200%_100%] bg-linear-to-r from-transparent via-white/3 to-transparent" />

							{/* Tower placeholder */}
							<div className="absolute left-[1%] top-[2%] hidden w-[244px] overflow-hidden rounded-md border border-white/8 bg-black/60 md:block">
								<div className="flex items-center justify-between border-b border-white/8 px-3 py-2.5">
									<div className="h-3 w-16 rounded bg-white/10" />
									<div className="h-4 w-14 rounded bg-white/10" />
								</div>
								{Array.from({ length: 12 }).map((_, i) => (
									<div
										key={i}
										className="flex h-[26px] items-center gap-2 px-2"
										style={{ opacity: 1 - i * 0.07 }}
									>
										<div className="h-3 w-4 rounded bg-white/8" />
										<div className="h-3.5 w-[3px] rounded-full bg-white/10" />
										<div className="h-3 w-9 rounded bg-white/8" />
										<div className="flex-1" />
										<div className="h-3 w-10 rounded bg-white/8" />
									</div>
								))}
							</div>

							<div className="relative z-10 w-[min(92%,380px)] rounded-lg border border-white/10 bg-black/75 p-6 text-center shadow-2xl backdrop-blur-md">
								{selectedRace && (
									<div className="mb-4 flex items-center justify-center gap-2.5">
										<CountryFlag
											country={
												schedule.find((r) => r.round === selectedRace.round)
													?.country
											}
											size={20}
										/>
										<span className="text-sm font-black uppercase tracking-[0.12em] text-white">
											{schedule.find((r) => r.round === selectedRace.round)
												?.event || `Round ${selectedRace.round}`}
										</span>
										<span className="text-sm text-gray-400">
											{selectedRace.year}
										</span>
									</div>
								)}

								{genStatus?.status === 'error' ?
									<>
										<div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10">
											<FaTimes className="text-lg text-red-400" />
										</div>
										<p className="mb-1 text-sm font-semibold text-red-200">
											Generation failed
										</p>
										<p className="mx-auto mb-4 max-w-xs text-xs leading-relaxed text-gray-400">
											{genStatus.message}
										</p>
										<button
											onClick={() => selectRace(selectedRace)}
											className="rounded-md bg-red-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-red-600/20 transition-all hover:bg-red-500 active:scale-95"
										>
											Try again
										</button>
									</>
								:	<>
										<p className="text-sm font-semibold text-white">
											{genStatus ? 'Building the replay…' : 'Loading the replay…'}
										</p>
										<p className="mt-1 text-xs text-gray-400">
											{genStatus ?
												'First load of a race takes up to a minute.'
											:	'Fetching positions and timing.'}
										</p>
										<div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10">
											<div className="h-full w-1/2 animate-shimmer rounded-full bg-red-600" />
										</div>
									</>
								}
							</div>
						</div>
					</div>
				: sessionData ?
					/* ── Full visualization ── */
					<div className="animate-fade-in">
						{/* Event title for small screens (the stage shows it on large ones) */}
						<div className="mb-3 flex items-center gap-3 lg:hidden">
							<CountryFlag country={sessionData.info.country} size={22} />
							<div>
								<h2 className="text-sm font-black uppercase tracking-[0.12em] text-white">
									{sessionData.info.event}
								</h2>
								<p className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
									{sessionData.info.circuit} / {totalLaps} laps
								</p>
							</div>
						</div>

						{/* Broadcast replay stage: the map fills the frame, everything else floats on it */}
						<div
							ref={replayShellRef}
							className={isReplayFullscreen ? 'h-full w-full bg-[#050505]' : ''}
						>
							<div
								className={`relative overflow-hidden bg-[#0a0a0a] ${
									isReplayFullscreen ? 'h-full' : (
										'rounded-xl border border-white/8 shadow-[0_30px_80px_rgba(0,0,0,0.6)]'
									)
								}`}
							>
								<div
									ref={stageRef}
									style={
										isReplayFullscreen ?
											{ height: '100%' }
										:	{ height: 'clamp(560px, calc(100vh - 176px), 1000px)' }
									}
									className={`relative w-full ${!controlsVisible ? 'cursor-none' : ''}`}
									onMouseMove={() => {
										setControlsVisible(true);
										clearTimeout(controlsTimerRef.current);
										if (playRef.current) {
											controlsTimerRef.current = setTimeout(
												() => setControlsVisible(false),
												3000
											);
										}
									}}
									onMouseLeave={() => {
										clearTimeout(controlsTimerRef.current);
										if (playRef.current) setControlsVisible(false);
									}}
								>
									<canvas
										ref={canvasRef}
										style={{ display: 'block', width: '100%', height: '100%' }}
										onClick={handleCanvasClick}
										onMouseMove={(e) => {
											e.currentTarget.style.cursor =
												hitTestCanvas(e) ? 'pointer' : '';
										}}
										aria-label="Track map. Click a car or an incident marker to select the driver."
									/>

									{/* Event title bar — top centre */}
									<div className="pointer-events-none absolute left-1/2 top-3 z-20 hidden -translate-x-1/2 items-stretch overflow-hidden rounded-md border border-white/10 bg-black/75 shadow-xl backdrop-blur-md lg:flex">
										<div className="w-1 bg-red-600" />
										<div className="flex items-center gap-2.5 px-3 py-1.5">
											<CountryFlag
												country={sessionData.info.country}
												size={20}
											/>
											<div>
												<div className="text-[12px] font-black uppercase leading-none tracking-[0.14em] text-white">
													{sessionData.info.event}
												</div>
												<div className="mt-1 text-[9px] font-semibold uppercase leading-none tracking-[0.2em] text-gray-500">
													{sessionData.info.circuit}
													<span className="mx-1.5 text-gray-700">/</span>
													{sessionData.info.date}
												</div>
											</div>
										</div>
										{currentWeather && (
											<div className="flex items-center gap-3 border-l border-white/10 px-3 text-[10px] font-bold uppercase tracking-wider">
												{(
													currentWeather.rainfall &&
													parseFloat(currentWeather.rainfall) > 0
												) ?
													<FaCloudRain className="text-[11px] text-sky-400" />
												:	<FaSun className="text-[11px] text-yellow-400" />}
												{currentWeather.air_temp != null && (
													<span className="text-gray-500">
														Air{' '}
														<span className="text-white tabular-nums">
															{currentWeather.air_temp}°
														</span>
													</span>
												)}
												{currentWeather.track_temp != null && (
													<span className="text-gray-500">
														Track{' '}
														<span className="text-white tabular-nums">
															{currentWeather.track_temp}°
														</span>
													</span>
												)}
												{currentWeather.humidity != null && (
													<span className="flex items-center gap-1 text-gray-500">
														<FaTint className="text-[8px] text-sky-400/70" />
														<span className="text-white tabular-nums">
															{currentWeather.humidity}%
														</span>
													</span>
												)}
												{currentWeather.wind_speed != null && (
													<span className="flex items-center gap-1 text-gray-500">
														<FaWind className="text-[8px] text-cyan-400/70" />
														<span className="text-white tabular-nums">
															{currentWeather.wind_speed}
														</span>
													</span>
												)}
											</div>
										)}
										{(sessionData.info.position_source ===
											'simulated_result_fallback' ||
											dnfCount > 0) && (
											<div className="flex items-center gap-1.5 border-l border-white/10 px-3 text-[9px] font-black uppercase tracking-[0.16em]">
												{sessionData.info.position_source ===
													'simulated_result_fallback' && (
													<span
														className="text-amber-300"
														title="Positions and timing gaps use final classification because lap-by-lap data was unavailable."
													>
														Estimated
													</span>
												)}
												{dnfCount > 0 && (
													<span className="text-red-400">{dnfCount} DNF</span>
												)}
											</div>
										)}
									</div>

									{/* Sector / track flags — under the title */}
									{activeFlags.length > 0 && (
										<div className="pointer-events-none absolute left-1/2 top-[3.9rem] z-20 flex -translate-x-1/2 flex-wrap justify-center gap-1.5">
											{activeFlags.map((f, i) => {
												const tone = {
													Yellow: 'bg-yellow-300 text-black',
													DoubleYellow: 'bg-amber-400 text-black',
													Red: 'bg-red-600 text-white',
													SC: 'bg-yellow-400 text-black',
													VSC: 'bg-yellow-400 text-black',
												};
												const label = {
													Yellow: 'YELLOW',
													DoubleYellow: 'DOUBLE YELLOW',
													Red: 'RED FLAG',
													SC: 'SAFETY CAR',
													VSC: 'VIRTUAL SAFETY CAR',
												};
												return (
													<div
														key={`${f.type}-${f.sector ?? 'track'}-${i}`}
														className={`flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[10px] font-black tracking-[0.16em] shadow-lg ${tone[f.type] || 'bg-white text-black'}`}
													>
														<FaFlag className="text-[8px]" />
														{label[f.type] || f.type}
														{f.scope === 'Sector' && f.sector && (
															<span className="opacity-70">S{f.sector}</span>
														)}
													</div>
												);
											})}
										</div>
									)}

									{/* View controls — top right */}
									<div
										className="absolute right-3 top-3 z-30 flex items-center overflow-hidden rounded-md border border-white/10 bg-black/70 text-[9px] font-black uppercase tracking-[0.18em] backdrop-blur-md"
										onMouseDown={(e) => e.stopPropagation()}
									>
										{[
											['Tower', showTimingTower, setShowTimingTower],
											['Battle', showBattleHUD, setShowBattleHUD],
											['Feed', showRaceInsights, setShowRaceInsights],
										].map(([label, on, setOn]) => (
											<button
												key={label}
												type="button"
												onClick={() => setOn((prev) => !prev)}
												aria-pressed={on}
												className={`border-r border-white/10 px-2.5 py-1.5 transition-colors ${
													on ? 'bg-white text-black' : 'text-gray-400 hover:text-white'
												}`}
											>
												{label}
											</button>
										))}
										<button
											type="button"
											onClick={toggleReplayFullscreen}
											className="px-2.5 py-1.5 text-gray-300 transition-colors hover:text-white"
											aria-label={isReplayFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
											title={isReplayFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
										>
											{isReplayFullscreen ?
												<FaCompress className="text-[10px]" />
											:	<FaExpand className="text-[10px]" />}
										</button>
									</div>

									{/* Timing tower — floating, drag it by its header */}
									{showTimingTower && (
										<div
											className={`absolute z-40 flex ${isDraggingHUD ? 'cursor-grabbing' : 'cursor-grab'}`}
											style={{
												left: `${battleHUDPos.x}%`,
												top: `${battleHUDPos.y}%`,
												maxHeight: `calc(${100 - battleHUDPos.y}% - 96px)`,
												userSelect: 'none',
											}}
											onMouseDown={handleHUDMouseDown}
										>
											<TimingTower
												lap={Math.max(1, lapNum)}
												totalLaps={totalLaps}
												isPreRace={isPreRaceState}
												isFinished={leaderFinished}
												board={currentBoard}
												drivers={sessionData.drivers}
												flags={activeFlags}
												gapMode={gapMode}
												onGapModeChange={setGapMode}
												trains={battleTrains}
												activeBattle={activeBattle}
												trainIndex={activeBattleIndex}
												showBattle={showBattleHUD}
												compoundFor={(abbr) =>
													compoundAt(compoundByLap, abbr, carLap(posMap[abbr], lapNum))
												}
												trendFor={(ahead, behind) =>
													intervalTrend(battleState.history, ahead, behind, battleSecond)
												}
												drsFor={(interval) => hasDrs(interval, lapNum, battleNeutralised)}
												overtakeFor={overtakeChance}
												horizonLaps={oddsHorizon}
												isInPit={isInPit}
												isStopped={(abbr) => stoppedNow.has(abbr)}
												fastestAbbr={isPreRaceState ? null : visibleFastestLap?.abbr}
												selectedDriver={selectedDriver}
												onSelectDriver={handleDriverClick}
												onPrevBattle={() => cycleBattle(-1)}
												onNextBattle={() => cycleBattle(1)}
												onClose={() => setShowTimingTower(false)}
											/>
										</div>
									)}

									{/* Race feed — top right, under the controls */}
									{showRaceInsights && visibleInsights.length > 0 && (
										<div
											className={`absolute right-3 top-12 z-20 flex flex-col overflow-hidden rounded-md border border-white/10 bg-black/75 shadow-xl backdrop-blur-md ${
												isReplayFullscreen ? 'w-80' : 'w-72'
											}`}
											style={{ maxHeight: 'min(46%, 380px)' }}
										>
											<div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3 py-2">
												<h4 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-white">
													<span className="h-3 w-1 bg-red-600" />
													Race Feed
												</h4>
												<span className="text-[9px] font-bold tabular-nums text-gray-500">
													{visibleInsights.length}
												</span>
											</div>
											<div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
												{[...visibleInsights]
													.reverse()
													.slice(0, 10)
													.map((evt, i) => (
														<button
															type="button"
															key={`${evt.type}-${evt.time_sec}-${i}`}
															onClick={() => evt.abbr && setSelectedDriver(evt.abbr)}
															disabled={!evt.abbr}
															className={`flex w-full gap-2.5 border-b border-white/5 px-3 py-2 text-left transition-colors enabled:hover:bg-white/6 ${
																evt.abbr && evt.abbr === selectedDriver ? 'bg-white/10'
																: i === 0 ? 'bg-white/4'
																: ''
															}`}
														>
															<span
																className="mt-0.5 w-[3px] shrink-0 self-stretch rounded-full"
																style={{ backgroundColor: evt.color || '#666' }}
															/>
															<div className="min-w-0 flex-1">
																<div className="flex items-center justify-between gap-2">
																	<span className="truncate text-[10px] font-black uppercase tracking-wider text-white">
																		{evt.title}
																	</span>
																	<span className="shrink-0 text-[9px] font-bold tabular-nums text-gray-500">
																		LAP {evt.lap}
																	</span>
																</div>
																<p className="mt-0.5 text-[10px] leading-snug text-gray-400">
																	{evt.detail}
																</p>
															</div>
														</button>
													))}
											</div>
										</div>
									)}

									{/* Result, once every car is home */}
									{showResult && (
										<div className="pointer-events-none absolute inset-x-3 bottom-24 top-12 z-50 flex items-center justify-center">
											<div className="pointer-events-auto flex max-h-full w-full max-w-[420px] overflow-y-auto">
												<RaceFinishCard
													event={sessionData.info.event}
													result={result}
													drivers={sessionData.drivers}
													fastestLap={
														visibleFastestLap && {
															abbr: visibleFastestLap.abbr,
															lap: visibleFastestLap.lap,
															time: visibleFastestLap.lapTime,
														}
													}
													onReplay={watchLastLap}
													onClose={() => setResultClosed(true)}
												/>
											</div>
										</div>
									)}

									{/* Playback bar — bottom */}
									<div
										className={`absolute inset-x-0 bottom-0 z-30 bg-linear-to-t from-black via-black/80 to-transparent px-4 pb-3 pt-10 transition-opacity duration-500 ${controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
										style={{ cursor: 'default' }}
										onMouseDown={(e) => e.stopPropagation()}
									>
										<div className="flex items-center gap-3">
											<span className="w-14 shrink-0 text-right font-mono text-[10px] tabular-nums text-gray-300">
												{formatTime(displayTime)}
											</span>
											<input
												type="range"
												min={0}
												max={maxTime}
												step={0.5}
												value={displayTime}
												onChange={handleSeek}
												aria-label="Replay position"
												className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/10
												[&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgba(220,38,38,0.9)]
												[&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
												style={{
													background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${maxTime > 0 ? (displayTime / maxTime) * 100 : 0}%, rgba(255,255,255,0.12) ${maxTime > 0 ? (displayTime / maxTime) * 100 : 0}%, rgba(255,255,255,0.12) 100%)`,
												}}
											/>
											<span className="w-14 shrink-0 font-mono text-[10px] tabular-nums text-gray-600">
												{formatTime(maxTime)}
											</span>
										</div>

										<div className="mt-2 flex items-center justify-between gap-3">
											{/* Transport */}
											<div className="flex items-center gap-0.5">
												<button
													onClick={handleRestart}
													className="flex h-8 w-8 items-center justify-center rounded text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
													title="Restart"
													aria-label="Restart"
												>
													<FaRedo className="text-[10px]" />
												</button>
												<button
													onClick={() => {
														timeRef.current = Math.max(0, timeRef.current - 5);
														setDisplayTime(timeRef.current);
													}}
													className="flex h-8 w-8 items-center justify-center rounded text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
													title="Back 5s (←)"
													aria-label="Back 5 seconds"
												>
													<FaFastBackward className="text-[10px]" />
												</button>
												<button
													onClick={togglePlay}
													className="mx-1 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-transform hover:scale-105 active:scale-95"
													title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
													aria-label={isPlaying ? 'Pause' : 'Play'}
												>
													{isPlaying ?
														<FaPause className="text-xs" />
													:	<FaPlay className="ml-0.5 text-xs" />}
												</button>
												<button
													onClick={() => {
														timeRef.current = Math.min(
															timeRef.current + 5,
															dataRef.current?.info?.duration_sec ?? Infinity
														);
														setDisplayTime(timeRef.current);
													}}
													className="flex h-8 w-8 items-center justify-center rounded text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
													title="Forward 5s (→)"
													aria-label="Forward 5 seconds"
												>
													<FaFastForward className="text-[10px]" />
												</button>
											</div>

											{/* Lap navigation */}
											<div className="flex items-center gap-1 rounded border border-white/10 bg-black/60 px-1.5 py-1">
												<button
													onClick={() => jumpToLap(lapNum - 1)}
													disabled={lapNum <= 1}
													className="flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-colors hover:text-white disabled:opacity-20"
													aria-label="Previous lap"
												>
													<FaStepBackward className="text-[8px]" />
												</button>
												<span className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-500">
													Lap
												</span>
												<input
													type="number"
													min={1}
													max={totalLaps}
													value={lapInput || lapNum}
													onChange={(e) => setLapInput(e.target.value)}
													onBlur={() => {
														const v = parseInt(lapInput);
														if (v >= 1 && v <= totalLaps) jumpToLap(v);
														setLapInput('');
													}}
													onKeyDown={(e) => {
														if (e.key === 'Enter') {
															const v = parseInt(lapInput);
															if (v >= 1 && v <= totalLaps) jumpToLap(v);
															setLapInput('');
															e.target.blur();
														}
													}}
													aria-label="Jump to lap"
													className="w-8 rounded bg-transparent text-center text-[12px] font-black text-white focus:bg-white/10 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
												/>
												<span className="text-[11px] font-bold text-gray-600">
													/ {totalLaps}
												</span>
												<button
													onClick={() => jumpToLap(lapNum + 1)}
													disabled={lapNum >= totalLaps}
													className="flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-colors hover:text-white disabled:opacity-20"
													aria-label="Next lap"
												>
													<FaStepForward className="text-[8px]" />
												</button>
											</div>

											{/* Speed */}
											<div className="flex items-center overflow-hidden rounded border border-white/10 bg-black/60">
												{SPEEDS.map((s) => (
													<button
														key={s}
														onClick={() => setSpeed(s)}
														className={`px-2 py-1 text-[10px] font-black tabular-nums transition-colors ${speed === s ? 'bg-white text-black' : 'text-gray-500 hover:bg-white/10 hover:text-white'}`}
													>
														{s}×
													</button>
												))}
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						<div className="mt-5 grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-5">
							<div className="relative overflow-hidden rounded-xl border border-white/8 bg-[#0c0c0e]/95 p-5 before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-red-600">
								<div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
									<div>
										<div className="flex items-center gap-2">
											<div className="w-9 h-9 rounded-md bg-red-600/15 border border-red-500/25 flex items-center justify-center">
												<FaExchangeAlt className="text-red-400 text-sm" />
											</div>
											<div>
												<h3 className="text-[13px] font-black uppercase tracking-[0.14em] text-white">
													Overtake Simulator
												</h3>
												<p className="text-[11px] text-gray-500 mt-0.5">
													Chance of a pass between two cars, worked out once a lap
													from what was known at the time.
												</p>
											</div>
										</div>
										<div className="flex flex-wrap gap-2 mt-3">
											<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] font-medium text-gray-300">
												Model {overtakeMeta?.best_model_name || '—'}
											</span>
											<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] font-medium text-gray-300">
												Horizon{' '}
												{oddsHorizon} laps
											</span>
											<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] font-medium text-gray-300">
												Mode{' '}
												{odds.sourceMode === 'estimated_result_fallback' ?
													'Estimated replay'
												:	odds.sourceMode.replace('_', ' ') || '—'}
											</span>
											<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] font-medium text-gray-300">
												Features{' '}
												{(overtakeMeta?.numeric_features?.length || 0) +
													(overtakeMeta?.categorical_features?.length || 0)}
											</span>
										</div>
									</div>
									{overtakeMeta?.test_metrics && (
										<div className="grid grid-cols-2 gap-2 min-w-[220px]">
											<div className="rounded-md bg-black/40 border border-white/8 px-3 py-2">
												<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
													ROC AUC
												</div>
												<div className="text-sm font-bold text-white mt-1">
													{overtakeMeta.test_metrics.roc_auc?.toFixed?.(3) ||
														'—'}
												</div>
											</div>
											<div className="rounded-md bg-black/40 border border-white/8 px-3 py-2">
												<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
													PR AUC
												</div>
												<div className="text-sm font-bold text-white mt-1">
													{overtakeMeta.test_metrics.pr_auc?.toFixed?.(3) ||
														'—'}
												</div>
											</div>
										</div>
									)}
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5">
									<div className="relative z-20">
										<CustomOvertakeDropdown
											label="Attacker"
											value={overtakeAttacker}
											options={activeGridDriverOptions}
											onChange={(val) => setOvertakeAttacker(val)}
											placeholder="Select attacker"
										/>
									</div>
									<div className="relative z-10">
										<CustomOvertakeDropdown
											label="Target"
											value={overtakeTarget}
											options={activeGridDriverOptions}
											onChange={(val) => setOvertakeTarget(val)}
											placeholder="Select target"
										/>
									</div>
								</div>

								<div className="mt-4 rounded-md border border-white/8 bg-black/40 p-4 min-h-[180px] relative overflow-hidden">
									{/* Industrial approach: Subtle loading overlay instead of replacing content with text */}
									{odds.loading && (
										<div className="absolute inset-x-0 top-0 h-1 z-30 overflow-hidden">
											<div className="h-full w-full bg-red-500/10">
												<div className="h-full w-1/3 bg-red-500/50 animate-shimmer" />
											</div>
										</div>
									)}

									{selectedOvertakePair ?
										<div>
											<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
												<div>
													<div className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
														Selected Pair
													</div>
													<div className="text-xl font-bold text-white mt-1">
														{selectedOvertakePair.attacker_driver} vs{' '}
														{selectedOvertakePair.target_driver}
													</div>
													<p className="text-sm text-gray-400 mt-1">
														P{selectedCar?.position} attacking P{targetCar?.position}.
														At the end of lap {selectedOvertakePair.lap},{' '}
														{selectedOvertakePair.cars_between} car
														{selectedOvertakePair.cars_between === 1 ?
															''
														:	's'}{' '}
														between.
													</p>
												</div>
												<div className="rounded-md bg-white px-4 py-3 text-black min-w-[180px]">
													<div className="text-[10px] font-black uppercase tracking-[0.2em] text-black/60">
														Within {oddsHorizon} laps
													</div>
													<div className="text-3xl font-black text-black mt-1 tabular-nums">
														{formatProbability(selectedOvertakePair.p_overtake)}
													</div>
													<div className="text-[11px] font-semibold text-black/60 mt-0.5">
														As of lap {selectedOvertakePair.lap}
													</div>
												</div>
											</div>

											<div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-4">
												<div className="rounded-md bg-white/4 border border-white/8 px-3 py-2">
													<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
														Gap to car ahead, now
													</div>
													<div className="text-sm font-mono text-white mt-1">
														{formatGapValue(selectedCar?.gapAhead)}
													</div>
												</div>
												<div className="rounded-md bg-white/4 border border-white/8 px-3 py-2">
													<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
														Cars Between
													</div>
													<div className="text-sm font-mono text-white mt-1">
														{selectedOvertakePair.cars_between}
													</div>
												</div>
												<div className="rounded-md bg-white/4 border border-white/8 px-3 py-2">
													<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
														Lap Time Delta
													</div>
													<div className="text-sm font-mono text-white mt-1">
														{formatGapValue(
															selectedOvertakePair.pace_advantage,
															{
																showPlus: true,
															}
														)}
													</div>
												</div>
												<div className="rounded-md bg-white/4 border border-white/8 px-3 py-2">
													<div className="text-[9px] uppercase tracking-[0.18em] text-gray-600">
														Track Context
													</div>
													<div className="text-sm text-white mt-1">
														{selectedOvertakePair.flag_type || 'Green'}
													</div>
												</div>
											</div>

											<div className="flex flex-wrap gap-2 mt-4">
												<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] text-gray-300">
													Attacker tyre {selectedOvertakePair.attacker_compound}
												</span>
												<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] text-gray-300">
													Target tyre {selectedOvertakePair.target_compound}
												</span>
												<span className="px-2 py-1 rounded-sm bg-white/5 border border-white/8 uppercase tracking-wider text-[10px] text-gray-300">
													DRS proxy{' '}
													{selectedOvertakePair.drs_window_proxy ?
														'Open'
													:	'Out of range'}
												</span>
												{selectedOvertakePair.is_sc ?
													<span className="px-2 py-1 rounded-lg bg-yellow-500/12 border border-yellow-500/20 text-[10px] text-yellow-200">
														Safety Car on lap {selectedOvertakePair.lap}
													</span>
												:	null}
												{selectedOvertakePair.is_vsc ?
													<span className="px-2 py-1 rounded-lg bg-yellow-500/12 border border-yellow-500/20 text-[10px] text-yellow-200">
														VSC on lap {selectedOvertakePair.lap}
													</span>
												:	null}
											</div>
										</div>
									:	<div className="h-full flex flex-col justify-center">
											<p className="text-sm text-gray-300">
												{odds.message ||
													odds.error ||
													odds.selectedMessage ||
													(overtakeAttacker && overtakeTarget ?
														'Working out the odds. They appear when both cars have finished the lap.'
													:	'Select an attacker and a target to see the chance of a pass.')}
											</p>
											<p className="text-xs text-gray-600 mt-2">
												The attacker must currently be behind the target and
												both drivers must still be active in the replay state.
											</p>
										</div>
									}
								</div>
							</div>

							<div className="relative overflow-hidden rounded-xl border border-white/8 bg-[#0c0c0e]/95 p-5 before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-red-600">
								<div className="flex items-center justify-between">
									<div>
										<h3 className="text-[13px] font-black uppercase tracking-[0.14em] text-white">
											Best Opportunities
										</h3>
										<p className="text-[11px] text-gray-500 mt-0.5">
											Cars within {OPPORTUNITY_GAP.toFixed(1)}s of the car ahead now.
											Chance of a pass within {oddsHorizon} laps, updated each lap.
										</p>
									</div>
									<div className="text-[10px] text-gray-500 font-mono">
										{topOvertakePairs.length} battles
									</div>
								</div>

								<div className="mt-4 space-y-2">
									{topOvertakePairs.length > 0 ?
										topOvertakePairs.map(({ pair, car, ahead }) => (
											<button
												key={`${pair.attacker_driver}-${pair.target_driver}`}
												type="button"
												onClick={() => {
													setOvertakeAttacker(pair.attacker_driver);
													setOvertakeTarget(pair.target_driver);
												}}
												className={`w-full text-left rounded-md border-l-2 border px-3 py-2.5 transition-all ${
													(
														selectedOvertakePair?.attacker_driver ===
															pair.attacker_driver &&
														selectedOvertakePair?.target_driver ===
															pair.target_driver
													) ?
														'bg-white/[0.07] border-white/15 border-l-red-500'
													:	'bg-black/30 border-white/6 border-l-white/15 hover:bg-white/5'
												}`}
											>
												<div className="flex items-center justify-between gap-3">
													<div>
														<div className="text-sm font-bold text-white">
															{pair.attacker_driver}{' '}
														<span className="text-red-500">›</span>{' '}
														{pair.target_driver}
														</div>
														<div className="text-[11px] text-gray-500 mt-1">
															P{car.position} attacking P{ahead.position} • Gap{' '}
															<span className="tabular-nums">{formatGapValue(car.gapAhead)}</span>
														</div>
													</div>
													<div className="text-right">
														<div className="text-lg font-black text-white tabular-nums">
															{formatProbability(pair.p_overtake)}
														</div>
														<div className="text-[10px] text-gray-400">
															as of lap {pair.lap}
														</div>
													</div>
												</div>
											</button>
										))
									:	<div className="rounded-md border border-white/8 bg-black/30 px-4 py-8 text-center">
											<p className="text-sm text-gray-400">
												{odds.message ||
													odds.error ||
													(odds.loading && 'Working out the odds for this lap.') ||
													'No cars are close enough to fight for position right now.'}
											</p>
										</div>
									}
								</div>
							</div>
						</div>
					</div>
				:	null}
			</div>
		</div>
	);
}
