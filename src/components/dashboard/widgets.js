'use client';

import {
	getCountryCode,
	getDriverImagePath,
	getTeamLogoPath,
	getTrackImagePath,
	parseRaceDateTime,
} from '@/components/schedule/scheduleHelpers';
import { getTelemetrySessionSnapshot } from '@/lib/api/scheduleApi';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
	FaBolt,
	FaBroadcastTower,
	FaChartLine,
	FaChevronRight,
	FaCloudRain,
	FaCloudSun,
	FaExternalLinkAlt,
	FaFlagCheckered,
	FaGlobe,
	FaMapMarkerAlt,
	FaNewspaper,
	FaProjectDiagram,
	FaStar,
	FaThermometerHalf,
	FaTrophy,
	FaWaveSquare,
} from 'react-icons/fa';
import DashboardCard from './DashboardCard';

const TEAM_ACCENTS = {
	mer: 'from-cyan-500/25 to-cyan-300/5 border-cyan-400/35',
	fer: 'from-red-500/25 to-red-300/5 border-red-400/35',
	rbr: 'from-blue-500/25 to-blue-300/5 border-blue-400/35',
	mcl: 'from-orange-500/25 to-orange-300/5 border-orange-400/35',
	haas: 'from-zinc-400/20 to-zinc-200/5 border-zinc-300/30',
	ast: 'from-emerald-500/25 to-emerald-300/5 border-emerald-400/35',
	wil: 'from-sky-500/25 to-sky-300/5 border-sky-400/35',
	rb: 'from-indigo-500/25 to-indigo-300/5 border-indigo-400/35',
	aud: 'from-slate-500/25 to-slate-300/5 border-slate-300/35',
	cad: 'from-blue-600/25 to-blue-300/5 border-blue-300/35',
	alp: 'from-pink-500/25 to-pink-300/5 border-pink-400/35',
	sau: 'from-lime-500/25 to-lime-300/5 border-lime-400/35',
};

const TEAM_COLOR_HEX = {
	'red bull': '#3671C6',
	'red bull racing': '#3671C6',
	mclaren: '#FF8000',
	ferrari: '#E8002D',
	mercedes: '#27F4D2',
	'aston martin': '#229971',
	alpine: '#FF87BC',
	williams: '#64C4FF',
	rb: '#6692FF',
	'racing bulls': '#6692FF',
	'kick sauber': '#52E252',
	sauber: '#52E252',
	'haas f1 team': '#B6BABD',
	haas: '#B6BABD',
	cadillac: '#1E3D6B',
	audi: '#9CA3AF',
};

function getTeamColorHex(teamName) {
	if (!teamName) return '#6b7280';
	const normalized = String(teamName).trim().toLowerCase();
	if (TEAM_COLOR_HEX[normalized]) return TEAM_COLOR_HEX[normalized];
	for (const [name, color] of Object.entries(TEAM_COLOR_HEX)) {
		if (normalized.includes(name)) return color;
	}
	return '#6b7280';
}

function hexToRgba(hex, alpha) {
	const clean = String(hex).replace('#', '').trim();
	const full =
		clean.length === 3 ?
			clean
				.split('')
				.map((ch) => ch + ch)
				.join('')
		:	clean;
	const r = parseInt(full.slice(0, 2), 16);
	const g = parseInt(full.slice(2, 4), 16);
	const b = parseInt(full.slice(4, 6), 16);
	if ([r, g, b].some((v) => Number.isNaN(v)))
		return `rgba(107,114,128,${alpha})`;
	return `rgba(${r},${g},${b},${alpha})`;
}

function getTeamAccentClass(teamName) {
	const logo = getTeamLogoPath(teamName);
	const code = logo?.split('/').pop()?.replace('.png', '');
	return TEAM_ACCENTS[code] || 'from-white/12 to-white/4 border-white/20';
}

function getPodiumPoints(position) {
	const pointsMap = { 1: 25, 2: 18, 3: 15 };
	return pointsMap[Number(position)] || 0;
}

function formatAverageFinish(value) {
	const numeric = Number(value);
	if (!Number.isFinite(numeric) || numeric <= 0) return 'TBA';
	return numeric.toFixed(1);
}

function getDriverRecentForm(driver) {
	const explicit =
		driver?.recent_form ||
		driver?.recentForm ||
		driver?.form ||
		driver?.last_results;
	if (Array.isArray(explicit) && explicit.length > 0) {
		return explicit.slice(-4).join(' - ');
	}
	if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();

	const wins = Number(driver?.wins || 0);
	const podiums = Number(driver?.podiums || 0);
	const top10 = Number(driver?.top10_finishes || 0);
	const dnf = Number(driver?.dnf_count || 0);
	const position = Number(driver?.position || 0);

	if (wins > 0) return `${wins} win${wins === 1 ? '' : 's'} this season`;
	if (podiums >= 3) return 'Podium rhythm';
	if (podiums > 0) return 'Top-three threat';
	if (position > 0 && position <= 6) return 'Front-pack pressure';
	if (top10 >= 4) return 'Points streak';
	if (dnf > 1) return 'Recovery watch';
	return 'Building momentum';
}

function clampNumber(value, min, max) {
	const numeric = Number(value);
	if (!Number.isFinite(numeric)) return min;
	return Math.min(max, Math.max(min, numeric));
}

function getMomentumSourceRows(driver) {
	const possibleSources = [
		driver?.momentum,
		driver?.recent_results,
		driver?.recentResults,
		driver?.race_results,
		driver?.raceResults,
		driver?.history,
		driver?.races,
		driver?.results,
		driver?.last_results,
	];
	return possibleSources.find(
		(source) => Array.isArray(source) && source.length > 0
	);
}

function buildMomentumSamples(driver, leaderPoints = 0) {
	const sourceRows = getMomentumSourceRows(driver);
	const currentPosition = Number(driver?.position || 0) || 1;

	if (sourceRows) {
		return sourceRows.slice(-7).map((row, index) => {
			const pointsScored =
				row?.points_scored ??
				row?.pointsScored ??
				row?.race_points ??
				row?.racePoints ??
				row?.points ??
				0;
			const championshipPosition =
				row?.championship_position ??
				row?.championshipPosition ??
				row?.position ??
				currentPosition;
			return {
				raceName:
					row?.race_name ||
					row?.event ||
					row?.grand_prix ||
					row?.name ||
					`Round ${row?.round || index + 1}`,
				pointsScored: Number(pointsScored) || 0,
				championshipPosition: Number(championshipPosition) || currentPosition,
				value:
					Number(
						row?.championship_points ?? row?.total_points ?? row?.points
					) ||
					Number(pointsScored) ||
					0,
			};
		});
	}

	const totalPoints = Number(driver?.points || 0);
	const wins = Number(driver?.wins || 0);
	const podiums = Number(driver?.podiums || 0);
	const top10 = Number(driver?.top10_finishes || 0);
	const avgFinish = Number(driver?.avg_finish || currentPosition + 4);
	const dnfCount = Number(driver?.dnf_count || 0);
	const raceCount = clampNumber(
		driver?.races_entered || Math.max(6, top10, wins + podiums, 6),
		5,
		7
	);
	const samples = [];
	let runningTotal = 0;

	for (let index = 0; index < raceCount; index += 1) {
		const progress = raceCount <= 1 ? 1 : index / (raceCount - 1);
		const pressureLift = wins * 1.7 + podiums * 0.9 + top10 * 0.28;
		const formWave = Math.sin((index + 1) * 1.18 + currentPosition) * 2.4;
		const lateCharge = progress * (8 - Math.min(currentPosition, 8)) * 0.55;
		const dnfDrag = index < dnfCount ? -3.5 : 0;
		const finishBias = Math.max(0, 10 - avgFinish) * 0.32;
		const rawPoints = Math.max(
			0,
			totalPoints / raceCount +
				formWave +
				lateCharge +
				pressureLift +
				finishBias +
				dnfDrag
		);
		const remainingPoints = Math.max(0, totalPoints - runningTotal);
		const pointsScored =
			index === raceCount - 1 ?
				remainingPoints
			:	Math.min(remainingPoints, Math.round(rawPoints));
		runningTotal += pointsScored;
		const positionDrift = Math.round((1 - progress) * (podiums > 0 ? 2 : 4));

		samples.push({
			raceName: `Round ${String(index + 1).padStart(2, '0')}`,
			pointsScored,
			championshipPosition: Math.max(1, currentPosition + positionDrift),
			value: runningTotal,
		});
	}

	if (samples.length > 0) {
		samples[samples.length - 1] = {
			...samples[samples.length - 1],
			pointsScored:
				samples[samples.length - 1].pointsScored +
				Math.max(0, totalPoints - runningTotal),
			championshipPosition: currentPosition,
			value: totalPoints,
		};
	}

	return samples.map((sample) => ({
		...sample,
		value: clampNumber(sample.value, 0, Math.max(leaderPoints, totalPoints, 1)),
	}));
}

const COUNTDOWN_REFRESH_LABEL = 'RAF';
const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const SESSION_DEFS = [
	{
		label: 'FP1',
		dateFields: ['fp1_date', 'first_practice_date', 'practice_1_date'],
		timeFields: ['fp1_time', 'first_practice_time', 'practice_1_time'],
	},
	{
		label: 'Sprint Shootout',
		dateFields: ['sprint_qualifying_date', 'sprint_shootout_date'],
		timeFields: ['sprint_qualifying_time', 'sprint_shootout_time'],
	},
	{
		label: 'Sprint',
		dateFields: ['sprint_date'],
		timeFields: ['sprint_time'],
	},
	{
		label: 'Qualifying',
		dateFields: ['qualifying_date', 'quali_date'],
		timeFields: ['qualifying_time', 'quali_time'],
	},
	{
		label: 'Race',
		dateFields: ['date', 'race_date', 'race_date_utc'],
		timeFields: ['time', 'race_time'],
	},
];

const TRACK_PROFILE_HINTS = [
	{
		match: ['monaco', 'singapore', 'baku', 'azerbaijan', 'las vegas'],
		label: 'Street precision',
	},
	{
		match: ['bahrain', 'saudi', 'qatar', 'abu dhabi', 'miami'],
		label: 'High traction',
	},
	{
		match: ['britain', 'silverstone', 'belgium', 'spa', 'japan', 'suzuka'],
		label: 'High speed flow',
	},
	{
		match: ['hungary', 'mexico', 'netherlands', 'zandvoort'],
		label: 'Technical rhythm',
	},
	{
		match: ['italy', 'monza', 'austria', 'canada'],
		label: 'Power and braking',
	},
];

function firstValue(source, fields) {
	for (const field of fields) {
		const value = source?.[field];
		if (value !== undefined && value !== null && value !== '') return value;
	}
	return null;
}

function formatNumber(value, decimals = 0) {
	const numeric = Number(value);
	if (!Number.isFinite(numeric)) return null;
	return numeric.toLocaleString('en-US', {
		maximumFractionDigits: decimals,
		minimumFractionDigits: decimals,
	});
}

function useLiveCountdown(targetDate, targetTime) {
	const target = useMemo(
		() => parseRaceDateTime(targetDate, targetTime),
		[targetDate, targetTime]
	);
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		if (!target) return undefined;

		let frameId;
		const tick = () => {
			setNow(Date.now());
			frameId = window.requestAnimationFrame(tick);
		};

		frameId = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(frameId);
	}, [target]);

	if (!target || Number.isNaN(target.getTime())) return null;

	const diffMs = Math.max(0, target.getTime() - now);
	const days = Math.floor(diffMs / MS_PER_DAY);
	const hours = Math.floor((diffMs % MS_PER_DAY) / MS_PER_HOUR);
	const minutes = Math.floor((diffMs % MS_PER_HOUR) / MS_PER_MINUTE);
	const seconds = Math.floor((diffMs % MS_PER_MINUTE) / MS_PER_SECOND);
	const milliseconds = Math.floor(diffMs % MS_PER_SECOND);

	return {
		days,
		hours,
		minutes,
		seconds,
		milliseconds,
		diffMs,
		isElapsed: diffMs === 0,
	};
}

function getRaceDistance(nextRace) {
	const explicitDistance = firstValue(nextRace, [
		'race_distance',
		'race_distance_km',
		'distance',
		'distance_km',
		'raceDistance',
	]);
	const circuitDistance = firstValue(nextRace?.circuit, [
		'race_distance',
		'race_distance_km',
		'distance',
		'distance_km',
	]);
	const distance = explicitDistance ?? circuitDistance;
	const numericDistance =
		distance === null || distance === undefined ?
			null
		:	Number.parseFloat(String(distance).replace(',', '.'));
	if (distance && (!Number.isFinite(numericDistance) || numericDistance > 0)) {
		const distanceText =
			typeof distance === 'number' ?
				`${formatNumber(distance, 1)} km`
			:	distance;
		return String(distanceText).toLowerCase().includes('km') ?
				distanceText
			:	`${distanceText} km`;
	}

	const laps = Number(
		firstValue(nextRace, ['laps', 'race_laps', 'total_laps']) ??
			firstValue(nextRace?.circuit, ['laps', 'race_laps', 'total_laps'])
	);
	const lengthKm = Number(
		firstValue(nextRace, ['circuit_length_km', 'track_length_km']) ??
			firstValue(nextRace?.circuit, [
				'length_km',
				'circuit_length_km',
				'track_length_km',
			])
	);

	if (Number.isFinite(laps) && Number.isFinite(lengthKm)) {
		return `${formatNumber(laps * lengthKm, 1)} km`;
	}

	return '305+ km GP distance';
}

function getRaceLaps(nextRace) {
	const laps =
		firstValue(nextRace, ['laps', 'race_laps', 'total_laps']) ??
		firstValue(nextRace?.circuit, ['laps', 'race_laps', 'total_laps']);
	if (!laps) return 'Race spec';
	return `${laps} laps`;
}

function getTrackProfile(nextRace) {
	const haystack = [
		nextRace?.race_name,
		nextRace?.event,
		nextRace?.country,
		nextRace?.location,
		nextRace?.circuit?.country,
		nextRace?.circuit?.location,
		nextRace?.circuit?.circuit_name,
		nextRace?.circuit_name,
	]
		.filter(Boolean)
		.join(' ')
		.toLowerCase();

	const match = TRACK_PROFILE_HINTS.find((hint) =>
		hint.match.some((token) => haystack.includes(token))
	);
	return match?.label || 'Balanced setup';
}

function buildWeatherPreview(nextRace, weekendBrief) {
	const direct =
		nextRace?.weather_preview ||
		nextRace?.weather ||
		weekendBrief?.weather_preview ||
		weekendBrief?.weather;

	if (direct && typeof direct === 'object') {
		return {
			label: direct.condition || direct.summary || 'Track weather',
			temp:
				direct.air_temp || direct.temperature || direct.temp ?
					`${direct.air_temp || direct.temperature || direct.temp} C`
				:	'Live scan',
			rain:
				direct.rainfall || direct.rain_chance || direct.precipitation ?
					`${direct.rainfall || direct.rain_chance || direct.precipitation}`
				:	'Rain watch',
			wind: direct.wind_speed ? `${direct.wind_speed} km/h` : 'Wind stable',
			source: 'Weekend feed',
			Icon: FaCloudSun,
		};
	}

	const country = String(
		nextRace?.country ||
			nextRace?.circuit?.country ||
			nextRace?.location ||
			nextRace?.race_name ||
			''
	).toLowerCase();
	const month = nextRace?.date ? new Date(nextRace.date).getUTCMonth() : null;
	const hot = /bahrain|saudi|qatar|abu dhabi|uae|singapore|miami/.test(country);
	const mixed =
		/britain|belgium|japan|brazil|netherlands|canada/.test(country) ||
		(month !== null && (month <= 2 || month >= 8));

	if (hot) {
		return {
			label: 'Hot track bias',
			temp: '29-36 C',
			rain: 'Low rain',
			wind: 'Thermal drift',
			source: 'Climate preview',
			Icon: FaThermometerHalf,
		};
	}

	if (mixed) {
		return {
			label: 'Mixed weather watch',
			temp: '14-24 C',
			rain: 'Variable',
			wind: 'Gust watch',
			source: 'Climate preview',
			Icon: FaCloudRain,
		};
	}

	return {
		label: 'Stable race window',
		temp: '18-28 C',
		rain: 'Moderate risk',
		wind: 'Light wind',
		source: 'Climate preview',
		Icon: FaCloudSun,
	};
}

function formatSessionTime(dateValue, timeValue) {
	const dt = parseRaceDateTime(dateValue, timeValue);
	if (!dt) return 'TBA';
	return dt.toLocaleString('en-US', {
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
	});
}

function buildWeekendSchedule(nextRace, weekendBrief) {
	const feedSessions =
		Array.isArray(weekendBrief?.sessions) ? weekendBrief.sessions : [];

	if (feedSessions.length > 0) {
		return feedSessions
			.slice()
			.sort(
				(a, b) =>
					new Date(a.start_utc || a.date || 0).getTime() -
					new Date(b.start_utc || b.date || 0).getTime()
			)
			.slice(0, 4)
			.map((session) => ({
				label: session.name || session.session_type || 'Session',
				time: formatSessionTime(
					session.start_utc || session.date,
					session.time
				),
				status: session.status || 'scheduled',
			}));
	}

	return SESSION_DEFS.map((session) => {
		const dateValue = firstValue(nextRace, session.dateFields);
		const timeValue = firstValue(nextRace, session.timeFields);
		return {
			label: session.label,
			time: formatSessionTime(dateValue, timeValue),
			status: dateValue || timeValue ? 'scheduled' : 'pending',
		};
	}).filter((session) => session.time !== 'TBA' || session.label === 'Race');
}

function getWeekendStatus(liveCountdown, weekendBrief) {
	if (weekendBrief?.is_race_week) {
		return {
			label: 'Race Week Active',
			tone: 'text-emerald-200',
			detail:
				weekendBrief?.last_completed_session?.name || 'Sessions in progress',
		};
	}

	if (!liveCountdown) {
		return {
			label: 'Awaiting Start Data',
			tone: 'text-zinc-200',
			detail: 'Race control feed pending',
		};
	}

	if (liveCountdown.isElapsed) {
		return {
			label: 'Race Window Live',
			tone: 'text-red-100',
			detail: 'Start sequence reached',
		};
	}

	if (liveCountdown.diffMs <= MS_PER_HOUR) {
		return {
			label: 'Final Call',
			tone: 'text-red-100',
			detail: 'Grid procedure imminent',
		};
	}

	if (liveCountdown.diffMs <= MS_PER_DAY) {
		return {
			label: 'Race Day',
			tone: 'text-amber-100',
			detail: 'Operations in launch mode',
		};
	}

	if (liveCountdown.diffMs <= 3 * MS_PER_DAY) {
		return {
			label: 'Weekend Build-up',
			tone: 'text-red-100',
			detail: 'Session planning active',
		};
	}

	return {
		label: 'Standby',
		tone: 'text-zinc-200',
		detail: 'Monitoring next race window',
	};
}

function RollingDigit({ char, urgent = false }) {
	const isDigit = /^\d$/.test(char);

	if (!isDigit) {
		return (
			<span className="flex h-10 w-3 items-center justify-center text-xl font-black text-red-200/80 md:h-14 md:text-2xl">
				{char}
			</span>
		);
	}

	const digit = Number(char);

	return (
		<span
			className={`relative flex h-10 w-6 overflow-hidden rounded-md border bg-black/80 shadow-[0_10px_24px_rgba(0,0,0,0.32)] md:h-14 md:w-8 ${
				urgent ? 'border-red-400/65' : 'border-white/15'
			}`}
		>
			<motion.span
				className="absolute inset-x-0 top-0 flex flex-col"
				animate={{ y: `-${digit * 10}%` }}
				transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }}
			>
				{Array.from({ length: 10 }).map((_, value) => (
					<span
						key={value}
						className="flex h-10 items-center justify-center font-mono text-2xl font-black leading-none text-white md:h-14 md:text-4xl"
					>
						{value}
					</span>
				))}
			</motion.span>
			<span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/20" />
			<AnimatePresence mode="popLayout">
				<motion.span
					key={char}
					className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/20 via-transparent to-black/20"
					initial={{ rotateX: -92, opacity: 0.9 }}
					animate={{ rotateX: 0, opacity: 0 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
					style={{ transformOrigin: '50% 0%' }}
				/>
			</AnimatePresence>
		</span>
	);
}

function FlipClockUnit({ label, value, pad = 2, urgent = false }) {
	const chars = String(value).padStart(pad, '0').split('');

	return (
		<div className="min-w-0">
			<div className="flex items-center gap-1">
				{chars.map((char, index) => (
					<RollingDigit
						key={`${label}-${index}`}
						char={char}
						urgent={urgent}
					/>
				))}
			</div>
			<p className="mt-2 text-[9px] font-black uppercase tracking-[0.22em] text-zinc-400">
				{label}
			</p>
		</div>
	);
}

export function KpisWidget({ kpis }) {
	return (
		<DashboardCard
			title="Performance KPIs"
			subtitle="Live snapshot of season readiness"
			bodyScrollable={false}
			fitContent
		>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
				{kpis.map((kpi, idx) => (
					<div
						key={kpi.label}
						className="group relative min-h-[142px] overflow-hidden rounded-lg border border-white/10 bg-[#08090b]/82 px-4 py-4 shadow-[0_14px_36px_rgba(0,0,0,0.28),0_1px_0_rgba(255,255,255,0.05)_inset] transition-colors hover:border-red-300/25"
					>
						<div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-red-300/50 via-white/20 to-transparent" />
						<div className="mb-4 flex items-start justify-between gap-3">
							<p className="max-w-[10rem] text-[10px] font-black uppercase leading-4 tracking-[0.18em] text-zinc-400">
								{kpi.label}
							</p>
							<span className="font-mono text-[10px] font-black text-zinc-600">
								0{idx + 1}
							</span>
						</div>
						<p className="text-3xl font-black leading-none tracking-tight text-white tabular-nums">
							{kpi.value}
						</p>
						<div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-white/8">
							<div
								className="h-full rounded-full bg-linear-to-r from-red-600 via-red-400 to-white/70"
								style={{ width: `${Math.max(6, kpi.progress || 0)}%` }}
							/>
						</div>
						<p className="mt-3 text-[11px] leading-5 text-zinc-500">
							{idx === 0 && 'Season progression tracked in real-time'}
							{idx === 1 && 'Critical milestone to prepare strategy stack'}
							{idx === 2 && 'Replay and telemetry readiness indicator'}
							{idx === 3 && 'Current operating championship context'}
							{idx === 4 && 'Weekend operating mode from the live feed'}
							{idx === 5 && 'Qualifying data density for race operations'}
						</p>
					</div>
				))}
			</div>
		</DashboardCard>
	);
}

export function NextRaceWidget({
	nextRace,
	nextRaceStart,
	formatDate,
	lastRace = null,
	schedule = [],
	weekendBrief = null,
}) {
	const matchingRace = useMemo(() => {
		if (!nextRace || !Array.isArray(schedule)) return null;
		return schedule.find(
			(race) =>
				Number(race?.round) === Number(nextRace?.round) ||
				String(race?.race_name || race?.event || '').toLowerCase() ===
					String(nextRace?.race_name || nextRace?.event || '').toLowerCase()
		);
	}, [nextRace, schedule]);
	const race = useMemo(
		() => ({
			...(matchingRace || {}),
			...(nextRace || {}),
			circuit: {
				...(matchingRace?.circuit || {}),
				...(nextRace?.circuit || {}),
			},
		}),
		[matchingRace, nextRace]
	);
	const liveCountdown = useLiveCountdown(race?.date, race?.time);
	const trackImage = getTrackImagePath(race);
	const countryCode = getCountryCode(race?.country || race?.circuit?.country);
	const countryName = race?.country || race?.circuit?.country || 'Host nation';
	const raceTitle = race?.race_name || race?.event || 'Next Grand Prix';
	const circuitName =
		race?.circuit?.circuit_name ||
		race?.circuit?.name ||
		race?.circuit_name ||
		race?.circuit ||
		'Circuit TBA';
	const location =
		race?.location || race?.circuit?.location || race?.circuit?.locality;
	const weatherOverview = buildWeatherPreview(race, weekendBrief);
	const WeatherIcon = weatherOverview.Icon;
	const weekendStatus = getWeekendStatus(liveCountdown, weekendBrief);
	const weekendSchedule = buildWeekendSchedule(race, weekendBrief).slice(0, 4);
	const isUrgent = Boolean(
		liveCountdown && liveCountdown.diffMs <= MS_PER_HOUR
	);
	const isRaceDay = Boolean(
		liveCountdown && liveCountdown.diffMs <= MS_PER_DAY
	);
	const quickFacts = [
		{
			label: 'Race Distance',
			value: getRaceDistance(race),
		},
		{
			label: 'Grand Prix Run',
			value: getRaceLaps(race),
		},
		{
			label: 'Circuit Profile',
			value: getTrackProfile(race),
		},
		{
			label: 'Round',
			value: race?.round ? `R${race.round}` : 'Season slot',
		},
	];

	return (
		<>
			<DashboardCard
				title="Race Control Hero"
				subtitle="Next race window, telemetry prep, and weekend status"
				fitContent
				mediaAlt={raceTitle}
				mediaClassName="object-cover"
				cardClassName={`min-h-[640px] w-full border ${isUrgent ? 'border-red-400/55 shadow-[0_0_42px_rgba(239,68,68,0.22)]' : 'border-white/12'}`}
				bodyClassName="h-full"
				rightSlot={
					<Link
						href="/track"
						target="_blank"
						rel="noreferrer"
						className="inline-flex items-center gap-1 rounded-full border border-red-400/40 bg-red-500/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-100 transition-colors hover:bg-red-500/35"
					>
						Open Track Lab <FaChevronRight className="text-[10px]" />
					</Link>
				}
			>
				{nextRace ?
					<div className="grid gap-4 xl:grid-cols-12 xl:items-stretch">
						{/* NEXT RACE - HERO */}
						<div className="xl:col-span-12">
							<DashboardCard
								title="Next Grand Prix"
								subtitle={weekendStatus.label}
								mediaSrc={trackImage}
								accentColor="#dc2626"
								fillHeight={false}
							>
								<div className="relative -m-5 overflow-hidden rounded-t-xl">
									<div className="relative h-48 w-full sm:h-56 lg:h-60">
										{/* <Image
										src={trackImage}
										alt={circuitName}
										fill
										className="object-cover opacity-30"
									/> */}
										<div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
										<div className="absolute inset-0 bg-gradient-to-r from-red-950/40 via-transparent to-transparent" />

										<div className="absolute inset-0 flex items-end justify-between p-5">
											<div>
												<div className="flex items-center gap-2">
													<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
													<p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-400">
														{weekendStatus.label}
													</p>
												</div>

												<h2 className="mt-2 text-4xl font-black uppercase leading-none tracking-tight text-white sm:text-5xl">
													{raceTitle}
												</h2>

												<p className="mt-1.5 text-sm text-zinc-400">
													{circuitName}
													{location ? ` • ${location}` : ''}
												</p>
											</div>

											{countryCode && (
												<div className="relative h-10 w-14 shrink-0 overflow-hidden rounded border border-white/15 shadow-lg sm:h-12 sm:w-20">
													<Image
														src={`/images/flags/${countryCode}.png`}
														alt={countryName}
														fill
														className="object-cover"
													/>
												</div>
											)}
										</div>
									</div>
								</div>

								<div className="grid grid-cols-3 gap-3 pt-5">
									<div className="rounded-lg border border-white/10 bg-black/30 p-3.5 transition-colors hover:border-white/20">
										<p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
											Date
										</p>
										<p className="mt-1.5 text-base font-bold text-white">
											{formatDate(race.date)}
										</p>
									</div>

									<div className="rounded-lg border border-white/10 bg-black/30 p-3.5 transition-colors hover:border-white/20">
										<p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
											Start Time
										</p>
										<p className="mt-1.5 truncate text-base font-bold text-white">
											{nextRaceStart}
										</p>
									</div>

									<div className="rounded-lg border border-white/10 bg-black/30 p-3.5 transition-colors hover:border-white/20">
										<p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
											Status
										</p>
										<p
											className={`mt-1.5 text-base font-bold ${weekendStatus.tone}`}
										>
											{weekendStatus.label}
										</p>
									</div>
								</div>
							</DashboardCard>
						</div>

						{/* LEFT COLUMN: COUNTDOWN + WEATHER STACKED */}
						<div className="flex flex-col gap-4 xl:col-span-8">
							{/* COUNTDOWN */}
							<DashboardCard
								title="Race Countdown"
								accentColor="#ef4444"
								fillHeight={false}
							>
								{liveCountdown ?
									<div className="grid grid-cols-4 gap-2.5">
										<FlipClockUnit
											label="Days"
											value={liveCountdown.days}
										/>
										<FlipClockUnit
											label="Hours"
											value={liveCountdown.hours}
										/>
										<FlipClockUnit
											label="Minutes"
											value={liveCountdown.minutes}
										/>
										<FlipClockUnit
											label="Seconds"
											value={liveCountdown.seconds}
										/>
									</div>
								:	<div className="flex h-24 items-center justify-center">
										<p className="text-sm text-zinc-500">
											Start time unavailable
										</p>
									</div>
								}
							</DashboardCard>

							{/* WEATHER */}
							<DashboardCard
								title="Weather Forecast"
								accentColor="#f97316"
								fillHeight={false}
							>
								<div className="space-y-4">
									<div className="flex items-center justify-between rounded-lg border border-orange-500/10 bg-orange-500/5 p-4">
										<div>
											<p className="text-3xl font-black text-white">
												{weatherOverview.temp}
											</p>

											<p className="mt-0.5 text-sm text-zinc-400">
												{weatherOverview.label}
											</p>
										</div>

										<WeatherIcon className="text-4xl text-orange-400" />
									</div>

									<div className="grid grid-cols-2 gap-3">
										<div className="rounded-lg border border-white/10 bg-black/30 p-3.5">
											<p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
												<WeatherIcon className="text-xs" />
												Rain
											</p>

											<p className="mt-1.5 text-base font-bold text-white">
												{weatherOverview.rain}
											</p>
										</div>

										<div className="rounded-lg border border-white/10 bg-black/30 p-3.5">
											<p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
												<WeatherIcon className="text-xs" />
												Wind
											</p>

											<p className="mt-1.5 text-base font-bold text-white">
												{weatherOverview.wind}
											</p>
										</div>
									</div>
								</div>
							</DashboardCard>
						</div>

						{/* CIRCUIT */}
						<div className="xl:col-span-4">
							<DashboardCard
								title="Circuit Layout"
								accentColor="#dc2626"
								fitContent={false}
							>
								<div className="relative h-[220px] rounded-lg bg-black/20">
									<Image
										src={trackImage}
										alt={circuitName}
										fill
										className="object-contain p-4 invert"
									/>
								</div>

								<div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3.5">
									<span className="text-sm font-bold text-white">
										{circuitName}
									</span>

									<span className="rounded-md bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-red-400">
										{countryName}
									</span>
								</div>
							</DashboardCard>
						</div>
					</div>
				:	<p className="text-gray-300">No upcoming race found.</p>}
			</DashboardCard>
			<div className="xl:col-span-4">
				<LastRaceWidget
					lastRace={lastRace}
					formatDate={formatDate}
				/>
			</div>
		</>
	);
}

function ChampionshipDriverCard({
	driver,
	leaderPoints,
	isFavorite,
	isDisabled,
	isFlipped,
	onFlip,
	onToggleFavorite,
	index = 0,
}) {
	const teamColor = getTeamColorHex(driver.team_name);
	const driverImage = getDriverImagePath(driver.driver_code);
	const progress =
		leaderPoints > 0 ?
			Math.max(12, (Number(driver.points || 0) / leaderPoints) * 100)
		:	0;
	const gapToLeader = Math.max(
		0,
		Number(leaderPoints || 0) - Number(driver.points || 0)
	);
	const initials = String(driver.driver_name || driver.driver_code || 'DR')
		.split(' ')
		.map((part) => part[0])
		.join('')
		.slice(0, 2)
		.toUpperCase();

	const handleKeyDown = (event) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onFlip();
		}
	};

	const handleFavoriteClick = (event) => {
		event.stopPropagation();
		if (!isFavorite && isDisabled) return;
		onToggleFavorite(driver.driver_code);
	};

	const cardShadow =
		isFavorite ?
			`0 20px 52px ${hexToRgba(teamColor, 0.28)}, 0 0 0 1px ${hexToRgba(teamColor, 0.68)}`
		:	`0 14px 34px rgba(0,0,0,0.34), 0 0 0 1px ${hexToRgba(teamColor, 0.18)}`;

	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 18, rotateX: -5 }}
			animate={{
				opacity: 1,
				y: isFavorite ? -5 : 0,
				rotateX: 0,
				zIndex: isFavorite ? 2 : 1,
			}}
			transition={{
				type: 'spring',
				stiffness: 360,
				damping: 30,
				delay: index * 0.035,
			}}
			className="group/card relative min-h-[268px] cursor-pointer"
			style={{ perspective: 1200 }}
			role="button"
			tabIndex={0}
			aria-label={`${driver.driver_name} championship card. Press to flip.`}
			onClick={onFlip}
			onKeyDown={handleKeyDown}
		>
			<motion.div
				className="relative h-full min-h-[268px] rounded-lg"
				animate={{ rotateY: isFlipped ? 180 : 0 }}
				transition={{ type: 'spring', stiffness: 260, damping: 28 }}
				style={{
					transformStyle: 'preserve-3d',
					boxShadow: cardShadow,
				}}
			>
				{isFavorite && (
					<motion.span
						className="pointer-events-none absolute -inset-1 rounded-xl opacity-70 blur-xl"
						style={{
							background: `radial-gradient(circle at 50% 0%, ${hexToRgba(teamColor, 0.42)}, transparent 62%)`,
						}}
						animate={{ opacity: [0.48, 0.86, 0.48], scale: [0.98, 1.02, 0.98] }}
						transition={{ duration: 2.3, repeat: Infinity }}
					/>
				)}

				<div
					className="absolute inset-0 overflow-hidden rounded-lg border border-white/12 bg-[#07080a] p-3"
					style={{
						backfaceVisibility: 'hidden',
						background: `linear-gradient(145deg, ${hexToRgba(teamColor, isFavorite ? 0.28 : 0.18)} 0%, rgba(7,8,10,0.96) 48%, rgba(7,8,10,0.92) 100%)`,
					}}
				>
					<div
						className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl transition-opacity group-hover/card:opacity-90"
						style={{ backgroundColor: hexToRgba(teamColor, 0.38) }}
					/>
					<div
						className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-55"
						style={{
							background: `linear-gradient(0deg, ${hexToRgba(teamColor, 0.24)}, transparent)`,
						}}
					/>

					<div className="relative z-10 flex h-full min-h-[244px] flex-col">
						<div className="flex items-start justify-between gap-2">
							<div>
								<p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/55">
									P{driver.position}
								</p>
								<p className="mt-1 line-clamp-2 text-lg font-black leading-tight text-white">
									{driver.driver_name}
								</p>
							</div>
							<button
								type="button"
								onClick={handleFavoriteClick}
								disabled={!isFavorite && isDisabled}
								className={`relative z-20 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all ${
									isFavorite ?
										'border-yellow-200/70 bg-yellow-400/18 text-yellow-200 shadow-[0_0_18px_rgba(250,204,21,0.34)]'
									:	'border-white/15 bg-black/38 text-white/55 hover:border-white/30 hover:text-white'
								} ${!isFavorite && isDisabled ? 'cursor-not-allowed opacity-45' : ''}`}
								aria-pressed={isFavorite}
								aria-label={
									isFavorite ?
										`Remove ${driver.driver_name} from favorites`
									:	`Add ${driver.driver_name} to favorites`
								}
							>
								<FaStar className="text-sm" />
							</button>
						</div>

						<div className="relative mt-4 flex flex-1 items-end justify-center overflow-hidden rounded-md border border-white/10 bg-black/28">
							{driverImage ?
								<Image
									src={driverImage}
									alt={driver.driver_name}
									fill
									sizes="240px"
									className="object-cover object-top transition-transform duration-500 group-hover/card:scale-105"
									onError={(event) => {
										event.currentTarget.style.display = 'none';
									}}
								/>
							:	<div className="flex h-full w-full items-center justify-center text-3xl font-black text-white/30">
									{initials}
								</div>
							}
							<div className="absolute inset-0 bg-linear-to-t from-black via-transparent to-transparent" />
							{isFavorite && (
								<motion.span
									className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-yellow-200/45 bg-black/58 px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-yellow-100 backdrop-blur-md"
									animate={{ y: [0, -2, 0], scale: [1, 1.04, 1] }}
									transition={{ duration: 1.8, repeat: Infinity }}
								>
									<FaStar className="text-[8px]" />
									Collected
								</motion.span>
							)}
						</div>

						<div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
							<div className="min-w-0">
								<p className="truncate text-[11px] font-semibold text-white/70">
									{driver.team_name}
								</p>
								<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/12">
									<motion.div
										className="h-full rounded-full"
										style={{
											background: `linear-gradient(90deg, ${hexToRgba(teamColor, 0.95)}, ${hexToRgba(teamColor, 0.42)})`,
										}}
										initial={{ width: 0 }}
										animate={{ width: `${progress}%` }}
										transition={{ duration: 0.75, delay: 0.1 + index * 0.03 }}
									/>
								</div>
							</div>
							<div className="text-right">
								<p className="text-2xl font-black leading-none text-white tabular-nums">
									{driver.points}
								</p>
								<p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
									pts
								</p>
							</div>
						</div>
					</div>
				</div>

				<div
					className="absolute inset-0 overflow-hidden rounded-lg border border-white/12 bg-[#08090b] p-3"
					style={{
						backfaceVisibility: 'hidden',
						transform: 'rotateY(180deg)',
						background: `linear-gradient(145deg, rgba(8,9,11,0.98) 0%, ${hexToRgba(teamColor, 0.2)} 100%)`,
					}}
				>
					<div
						className="pointer-events-none absolute inset-x-0 top-0 h-px"
						style={{
							background: `linear-gradient(90deg, transparent, ${hexToRgba(teamColor, 0.85)}, transparent)`,
						}}
					/>
					<div className="relative z-10 flex h-full min-h-[244px] flex-col">
						<div className="flex items-start justify-between gap-3">
							<div>
								<p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/50">
									Card Back
								</p>
								<p className="mt-1 text-lg font-black text-white">
									{driver.driver_code || 'DRV'}
								</p>
							</div>
							<span
								className="rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-white"
								style={{
									borderColor: hexToRgba(teamColor, 0.55),
									backgroundColor: hexToRgba(teamColor, 0.18),
								}}
							>
								{gapToLeader === 0 ? 'Leader' : `+${gapToLeader} pts`}
							</span>
						</div>

						<div className="mt-5 grid grid-cols-2 gap-2">
							{[
								{ label: 'Wins', value: driver.wins || 0, Icon: FaTrophy },
								{ label: 'Podiums', value: driver.podiums || 0, Icon: FaStar },
								{
									label: 'Avg Finish',
									value: formatAverageFinish(driver.avg_finish),
									Icon: FaChartLine,
								},
								{
									label: 'Recent Form',
									value: getDriverRecentForm(driver),
									Icon: FaBolt,
								},
							].map((stat) => {
								const StatIcon = stat.Icon;
								return (
									<div
										key={stat.label}
										className="min-h-[74px] rounded-md border border-white/10 bg-black/34 p-2.5"
									>
										<div className="mb-2 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.13em] text-white/46">
											<StatIcon
												className="text-[10px]"
												style={{ color: teamColor }}
											/>
											{stat.label}
										</div>
										<p className="break-words text-base font-black leading-tight text-white">
											{stat.value}
										</p>
									</div>
								);
							})}
						</div>

						<div className="mt-auto rounded-md border border-white/10 bg-white/[0.04] p-3">
							<div className="flex items-center justify-between gap-3">
								<p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/46">
									Status
								</p>
								<p className="text-xs font-bold text-white">
									{isFavorite ? 'Elevated favorite' : 'Tap star to collect'}
								</p>
							</div>
							<div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
								<motion.div
									className="h-full rounded-full"
									style={{ backgroundColor: teamColor }}
									animate={{
										width: isFavorite ? ['72%', '100%', '72%'] : `${progress}%`,
									}}
									transition={{
										duration: isFavorite ? 1.8 : 0.6,
										repeat: isFavorite ? Infinity : 0,
									}}
								/>
							</div>
						</div>
					</div>
				</div>
			</motion.div>
		</motion.div>
	);
}

export function ChampionshipPulseWidget({
	driverStandings,
	constructorStandings,
	favoriteDrivers = [],
	favoriteTeams = [],
	onToggleFavoriteDriver,
	onToggleFavoriteTeam,
	maxDrivers = 3,
	maxTeams = 3,
}) {
	const [flippedDriverCards, setFlippedDriverCards] = useState({});
	const safeFavoriteDrivers =
		Array.isArray(favoriteDrivers) ? favoriteDrivers : [];
	const safeFavoriteTeams = Array.isArray(favoriteTeams) ? favoriteTeams : [];
	const topDrivers = driverStandings.slice(0, 10);
	const topTeams = constructorStandings.slice(0, 10);
	const leaderPoints = topDrivers[0]?.points || 0;
	const selectedDrivers = topDrivers.filter((d) =>
		safeFavoriteDrivers.includes(d.driver_code)
	);
	const selectedTeams = topTeams.filter((t) =>
		safeFavoriteTeams.includes(t.team_name)
	);
	const featuredDrivers = driverStandings.slice(0, 3);
	const toggleDriverCard = (driverCode) => {
		setFlippedDriverCards((prev) => ({
			...prev,
			[driverCode]: !prev[driverCode],
		}));
	};
	const handleFavoriteDriverToggle = (driverCode) => {
		onToggleFavoriteDriver?.(driverCode);
	};

	return (
		<DashboardCard
			title="Championship Pulse"
			subtitle="Favorites + top performers"
		>
			<div className="mb-5 space-y-3 rounded-xl border border-white/20 bg-black/35 p-3 backdrop-blur-sm">
				<div>
					<p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-300">
						Favorite Drivers ({safeFavoriteDrivers.length}/{maxDrivers})
					</p>
					<div className="flex flex-wrap gap-2">
						{topDrivers.map((d) => {
							const active = safeFavoriteDrivers.includes(d.driver_code);
							const disabled =
								!active && safeFavoriteDrivers.length >= maxDrivers;
							return (
								<button
									key={d.driver_code}
									type="button"
									onClick={() => handleFavoriteDriverToggle(d.driver_code)}
									disabled={disabled}
									className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
										active ?
											'border-red-400/60 bg-red-500/20 text-red-100'
										:	'border-white/20 bg-black/35 text-gray-200 hover:border-white/35'
									} ${disabled ? 'cursor-not-allowed opacity-45' : ''}`}
								>
									{d.driver_code}
								</button>
							);
						})}
					</div>
				</div>

				<div>
					<p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-300">
						Favorite Teams ({safeFavoriteTeams.length}/{maxTeams})
					</p>
					<div className="flex flex-wrap gap-2">
						{topTeams.map((t) => {
							const active = safeFavoriteTeams.includes(t.team_name);
							const disabled = !active && safeFavoriteTeams.length >= maxTeams;
							return (
								<button
									key={t.team_name}
									type="button"
									onClick={() => onToggleFavoriteTeam?.(t.team_name)}
									disabled={disabled}
									className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
										active ?
											'border-red-400/60 bg-red-500/20 text-red-100'
										:	'border-white/20 bg-black/35 text-gray-200 hover:border-white/35'
									} ${disabled ? 'cursor-not-allowed opacity-45' : ''}`}
								>
									{t.team_name}
								</button>
							);
						})}
					</div>
				</div>
			</div>

			{(selectedDrivers.length > 0 || selectedTeams.length > 0) && (
				<div className="mb-5 space-y-3 rounded-xl border border-white/15 bg-black/35 p-3">
					<div className="flex items-center justify-between gap-3">
						<p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-300">
							Collected Favorites
						</p>
						<span className="rounded-full border border-yellow-200/25 bg-yellow-400/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-yellow-100">
							{selectedDrivers.length} Driver Cards
						</span>
					</div>

					{selectedDrivers.length > 0 && (
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
							{selectedDrivers.map((driver, index) => (
								<ChampionshipDriverCard
									key={`favorite-${driver.driver_code}`}
									driver={driver}
									leaderPoints={leaderPoints}
									isFavorite={safeFavoriteDrivers.includes(driver.driver_code)}
									isDisabled={
										!safeFavoriteDrivers.includes(driver.driver_code) &&
										safeFavoriteDrivers.length >= maxDrivers
									}
									isFlipped={Boolean(flippedDriverCards[driver.driver_code])}
									onFlip={() => toggleDriverCard(driver.driver_code)}
									onToggleFavorite={handleFavoriteDriverToggle}
									index={index}
								/>
							))}
						</div>
					)}

					{selectedTeams.length > 0 && (
						<div className="grid grid-cols-1 gap-2 md:grid-cols-2">
							{selectedTeams.map((team) => {
								const teamColor = getTeamColorHex(team.team_name);
								return (
									<div
										key={team.team_name}
										className="flex items-center justify-between rounded-lg border border-white/15 bg-black/45 px-3 py-2"
										style={{
											boxShadow: `0 0 24px ${hexToRgba(teamColor, 0.14)}`,
										}}
									>
										<div className="inline-flex min-w-0 items-center gap-2">
											{getTeamLogoPath(team.team_name) && (
												<div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/20 bg-white/10 p-1">
													<Image
														src={getTeamLogoPath(team.team_name)}
														alt={team.team_name}
														fill
														className="object-contain"
														onError={(e) => {
															e.currentTarget.style.display = 'none';
														}}
													/>
												</div>
											)}
											<span className="truncate font-semibold">
												{team.team_name}
											</span>
										</div>
										<span className="shrink-0 font-bold text-red-300">
											{team.points}
										</span>
									</div>
								);
							})}
						</div>
					)}
				</div>
			)}

			<div className="mb-4">
				<div className="mb-3 flex items-center justify-between gap-3">
					<p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-300">
						Championship Cards
					</p>
					<p className="text-[10px] font-medium text-gray-500">
						Tap a card to flip
					</p>
				</div>
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
					{featuredDrivers.length === 0 && (
						<p className="text-sm text-gray-300">
							No driver standings available.
						</p>
					)}
					{featuredDrivers.map((driver, index) => (
						<ChampionshipDriverCard
							key={`featured-${driver.driver_code || driver.position}`}
							driver={driver}
							leaderPoints={leaderPoints}
							isFavorite={safeFavoriteDrivers.includes(driver.driver_code)}
							isDisabled={
								!safeFavoriteDrivers.includes(driver.driver_code) &&
								safeFavoriteDrivers.length >= maxDrivers
							}
							isFlipped={Boolean(flippedDriverCards[driver.driver_code])}
							onFlip={() => toggleDriverCard(driver.driver_code)}
							onToggleFavorite={handleFavoriteDriverToggle}
							index={index}
						/>
					))}
				</div>
			</div>

			<div className="mt-4 rounded-xl border border-white/20 bg-black/45 px-4 py-3">
				<p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-gray-300">
					Constructors Leader
				</p>
				<div
					className={`rounded-lg border bg-linear-to-r px-3 py-2 ${getTeamAccentClass(constructorStandings[0]?.team_name)}`}
				>
					<div className="flex items-center justify-between gap-3">
						<div className="inline-flex items-center gap-2">
							{getTeamLogoPath(constructorStandings[0]?.team_name) && (
								<div className="relative h-8 w-8 overflow-hidden rounded-md border border-white/20 bg-white/10 p-1">
									<Image
										src={getTeamLogoPath(constructorStandings[0]?.team_name)}
										alt={constructorStandings[0]?.team_name || 'Team'}
										fill
										className="object-contain"
										onError={(e) => {
											e.currentTarget.style.display = 'none';
										}}
									/>
								</div>
							)}
							<p className="text-lg font-bold">
								{constructorStandings[0]?.team_name || 'TBA'}
							</p>
						</div>
						<p className="text-sm font-semibold text-gray-100">
							{constructorStandings[0]?.points || 0} pts
						</p>
					</div>
				</div>
			</div>
		</DashboardCard>
	);
}

function MomentumSparkline({ driver, teamColor, leaderPoints }) {
	const [activeIndex, setActiveIndex] = useState(null);
	const samples = buildMomentumSamples(driver, leaderPoints);
	const width = 260;
	const height = 82;
	const paddingX = 12;
	const paddingY = 10;
	const values = samples.map((sample) => Number(sample.value || 0));
	const maxValue = Math.max(...values, Number(leaderPoints || 0), 1);
	const minValue = Math.min(...values, 0);
	const span = Math.max(1, maxValue - minValue);
	const points = samples.map((sample, index) => {
		const x =
			samples.length <= 1 ?
				width / 2
			:	paddingX + (index / (samples.length - 1)) * (width - paddingX * 2);
		const y =
			height -
			paddingY -
			((Number(sample.value || 0) - minValue) / span) * (height - paddingY * 2);
		return { ...sample, x, y };
	});
	const path = points
		.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
		.join(' ');
	const areaPath =
		points.length > 0 ?
			`${path} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`
		:	'';
	const gradientId = `momentum-${String(driver?.driver_code || driver?.position || 'driver').replace(/[^a-zA-Z0-9_-]/g, '')}`;
	const activePoint = points[activeIndex ?? points.length - 1];

	return (
		<div className="relative rounded-md border border-white/10 bg-black/35 p-2">
			<motion.svg
				viewBox={`0 0 ${width} ${height}`}
				className="h-24 w-full overflow-visible"
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.35 }}
				onMouseLeave={() => setActiveIndex(null)}
			>
				<defs>
					<linearGradient
						id={`${gradientId}-line`}
						x1="0%"
						y1="0%"
						x2="100%"
						y2="0%"
					>
						<stop
							offset="0%"
							stopColor={hexToRgba(teamColor, 0.28)}
						/>
						<stop
							offset="52%"
							stopColor={teamColor}
						/>
						<stop
							offset="100%"
							stopColor="#ffffff"
						/>
					</linearGradient>
					<linearGradient
						id={`${gradientId}-area`}
						x1="0%"
						y1="0%"
						x2="0%"
						y2="100%"
					>
						<stop
							offset="0%"
							stopColor={hexToRgba(teamColor, 0.34)}
						/>
						<stop
							offset="100%"
							stopColor={hexToRgba(teamColor, 0)}
						/>
					</linearGradient>
				</defs>
				{[0.25, 0.5, 0.75].map((line) => (
					<line
						key={line}
						x1={paddingX}
						x2={width - paddingX}
						y1={paddingY + line * (height - paddingY * 2)}
						y2={paddingY + line * (height - paddingY * 2)}
						stroke="rgba(255,255,255,0.08)"
						strokeDasharray="3 6"
					/>
				))}
				{areaPath && (
					<motion.path
						d={areaPath}
						fill={`url(#${gradientId}-area)`}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ duration: 0.5 }}
					/>
				)}
				<motion.path
					d={path}
					fill="none"
					stroke={`url(#${gradientId}-line)`}
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
					initial={{ pathLength: 0 }}
					animate={{ pathLength: 1 }}
					transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
				/>
				{points.map((point, index) => {
					const active = activeIndex === index;
					return (
						<motion.circle
							key={`${point.raceName}-${index}`}
							cx={point.x}
							cy={point.y}
							r={active ? 5.2 : 3.5}
							fill={active ? '#ffffff' : teamColor}
							stroke="rgba(0,0,0,0.72)"
							strokeWidth="2"
							className="cursor-crosshair"
							onMouseEnter={() => setActiveIndex(index)}
							onFocus={() => setActiveIndex(index)}
							tabIndex={0}
							whileHover={{ scale: 1.4 }}
							transition={{ type: 'spring', stiffness: 420, damping: 24 }}
						/>
					);
				})}
				{activePoint && (
					<motion.line
						x1={activePoint.x}
						x2={activePoint.x}
						y1={paddingY}
						y2={height - paddingY}
						stroke={hexToRgba(teamColor, 0.5)}
						strokeDasharray="4 5"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
					/>
				)}
			</motion.svg>

			<AnimatePresence>
				{activePoint && (
					<motion.div
						key={`${driver?.driver_code}-${activePoint.raceName}-${activeIndex}`}
						className="pointer-events-none absolute right-2 top-2 min-w-[132px] rounded-md border border-white/15 bg-[#050507]/95 px-3 py-2 shadow-[0_18px_36px_rgba(0,0,0,0.36)] backdrop-blur-xl"
						initial={{ opacity: 0, y: 6, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 4, scale: 0.98 }}
						transition={{ duration: 0.18 }}
					>
						<p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/48">
							{activePoint.raceName}
						</p>
						<p className="mt-1 text-sm font-black text-white">
							{activePoint.pointsScored} pts
						</p>
						<p className="text-[11px] font-semibold text-zinc-300">
							Championship P{activePoint.championshipPosition}
						</p>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export function TitleFightWidget({ driverStandings, favoriteDrivers = [] }) {
	const contenders = driverStandings.slice(0, 6);
	const leaderPoints = contenders[0]?.points || 0;

	return (
		<DashboardCard
			title="Championship Momentum"
			subtitle="Points progression across the season"
			rightSlot={
				<span className="inline-flex items-center gap-2 rounded-full border border-red-400/35 bg-red-500/12 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-red-100">
					<FaWaveSquare className="text-[11px]" />
					Live Trace
				</span>
			}
		>
			<div className="space-y-3">
				{contenders.length === 0 && (
					<p className="text-sm text-gray-300">No standings data available.</p>
				)}
				{contenders.map((driver, index) => {
					const ratio =
						leaderPoints > 0 ? (driver.points / leaderPoints) * 100 : 0;
					const isFavorite = favoriteDrivers.includes(driver.driver_code);
					const teamColor = getTeamColorHex(driver.team_name);
					const leaderDelta = (leaderPoints || 0) - (driver.points || 0);
					const signedDelta =
						leaderDelta > 0 ? `+${leaderDelta}`
						: leaderDelta < 0 ? `-${Math.abs(leaderDelta)}`
						: '+0';

					const history = driver.standings_history || [];
					const firstPosition = history[0]?.position ?? driver.position;
					const currentPosition = Number(driver.position || 0);
					const positionGain =
						Number(firstPosition || currentPosition) - currentPosition;
					const markerPosition = clampNumber(ratio, 7, 96);

					return (
						<motion.div
							key={driver.driver_code}
							className={`group/momentum relative overflow-hidden rounded-lg border px-3 py-3 ${
								isFavorite ?
									'border-red-300/65 shadow-[0_0_32px_rgba(248,113,113,0.16)]'
								:	'border-white/12'
							}`}
							style={{
								background: `linear-gradient(135deg, ${hexToRgba(teamColor, isFavorite ? 0.25 : 0.16)} 0%, rgba(4,5,7,0.94) 42%, rgba(7,8,10,0.98) 100%)`,
							}}
							initial={{ opacity: 0, x: -16 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{
								type: 'spring',
								stiffness: 300,
								damping: 30,
								delay: index * 0.045,
							}}
							whileHover={{ y: -2 }}
						>
							<div
								className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl"
								style={{ backgroundColor: hexToRgba(teamColor, 0.18) }}
							/>

							<div className="relative z-10">
								<div className="mb-3 flex items-start justify-between gap-3">
									<div className="flex min-w-0 items-center gap-3">
										<div
											className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border bg-black/35 font-mono text-lg font-black text-white"
											style={{
												borderColor: hexToRgba(teamColor, 0.58),
												boxShadow: `0 0 18px ${hexToRgba(teamColor, 0.18)}`,
											}}
										>
											P{driver.position}
										</div>
										{getDriverImagePath(driver.driver_code) && (
											<div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border border-white/15 bg-white/8">
												<Image
													src={getDriverImagePath(driver.driver_code)}
													alt={driver.driver_name}
													fill
													className="object-cover object-top"
													onError={(e) => {
														e.currentTarget.style.display = 'none';
													}}
												/>
											</div>
										)}
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<p className="truncate text-base font-black text-white">
													{driver.driver_name}
												</p>
												{isFavorite && (
													<motion.span
														className="rounded-full border border-red-300/75 bg-red-500/24 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.14em] text-red-100"
														animate={{ opacity: [0.72, 1, 0.72] }}
														transition={{ duration: 1.7, repeat: Infinity }}
													>
														Tracked
													</motion.span>
												)}
											</div>
											<p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
												{driver.team_name}
											</p>
										</div>
									</div>
									<div className="text-right">
										<p className="font-mono text-2xl font-black leading-none text-white tabular-nums">
											{driver.points}
										</p>
										<p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
											pts
										</p>
									</div>
								</div>

								<div className="relative pt-4">
									<div className="absolute inset-x-0 top-[21px] h-px bg-linear-to-r from-white/5 via-white/20 to-white/5" />
									<motion.div
										className="h-3 overflow-hidden rounded-full border border-white/10 bg-black/60"
										initial={{ opacity: 0.55 }}
										animate={{ opacity: 1 }}
									>
										<motion.div
											className="h-full rounded-full"
											style={{
												background: `linear-gradient(90deg, ${hexToRgba(teamColor, 0.95)} 0%, ${hexToRgba(teamColor, 0.54)} 68%, rgba(255,255,255,0.82) 100%)`,
											}}
											initial={{ width: 0 }}
											animate={{ width: `${Math.max(8, ratio)}%` }}
											transition={{
												duration: 0.85,
												delay: 0.08 + index * 0.05,
												ease: [0.22, 1, 0.36, 1],
											}}
										/>
									</motion.div>
									<motion.div
										className="absolute top-0 -translate-x-1/2"
										style={{ left: `${markerPosition}%` }}
										initial={{ scale: 0.72, opacity: 0 }}
										animate={{ scale: 1, opacity: 1 }}
										transition={{
											type: 'spring',
											stiffness: 420,
											damping: 26,
											delay: 0.18 + index * 0.04,
										}}
									>
										<div
											className="rounded-full border bg-black px-2 py-0.5 font-mono text-[10px] font-black text-white shadow-[0_10px_22px_rgba(0,0,0,0.36)]"
											style={{
												borderColor: hexToRgba(teamColor, 0.72),
												boxShadow: `0 0 18px ${hexToRgba(teamColor, 0.28)}`,
											}}
										>
											P{driver.position}
										</div>
									</motion.div>
								</div>

								<div className="mt-4 grid grid-cols-3 gap-2">
									{[
										{ label: 'Gap to leader', value: signedDelta },
										{
											label: 'Season trend',
											value:
												positionGain > 0 ? `+${positionGain} pos`
												: positionGain < 0 ? `${positionGain} pos`
												: 'Hold',
										},
										{
											label: 'Wins / podiums',
											value: `${driver.wins + ' Wins' || 0} and ${driver.podiums + ' Total Podiums' || 0}`,
										},
									].map((stat) => (
										<div
											key={stat.label}
											className="rounded-md border border-white/10 bg-black/34 px-2.5 py-2"
										>
											<p className="text-[9px] font-black uppercase tracking-[0.14em] text-zinc-500">
												{stat.label}
											</p>
											<p className="mt-1 font-mono text-sm font-black text-white">
												{stat.value}
											</p>
										</div>
									))}
								</div>

								{history.length >= 2 && (
									<div className="mt-3">
										<p className="mb-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">
											Points progression
										</p>
										<MomentumSparkline
											driver={driver}
											teamColor={teamColor}
										/>
									</div>
								)}
							</div>
						</motion.div>
					);
				})}
			</div>
		</DashboardCard>
	);
}

export function ConstructorBattleWidget({
	constructorStandings,
	favoriteTeams = [],
}) {
	const teams = constructorStandings.slice(0, 8);
	const leaderPoints = teams[0]?.points || 0;

	return (
		<DashboardCard
			title="Constructor Power Index"
			subtitle="Team momentum and championship depth"
		>
			<div className="space-y-2">
				{teams.length === 0 && (
					<p className="text-sm text-gray-300">
						No constructor standings available.
					</p>
				)}
				{teams.map((team) => {
					const ratio =
						leaderPoints > 0 ? (team.points / leaderPoints) * 100 : 0;
					const isFavorite = favoriteTeams.includes(team.team_name);
					const teamColor = getTeamColorHex(team.team_name);
					return (
						<div
							key={team.team_name}
							className={`rounded-xl border bg-linear-to-r px-3 py-2.5 ${getTeamAccentClass(team.team_name)} ${
								isFavorite ?
									'border-red-300/75 shadow-[0_0_0_1px_rgba(251,113,133,0.5)]'
								:	''
							}`}
						>
							<div className="mb-1.5 flex items-center justify-between gap-2">
								<div className="inline-flex items-center gap-2">
									{getTeamLogoPath(team.team_name) && (
										<div className="relative h-6 w-6 overflow-hidden rounded-sm border border-white/25 bg-white/10 p-0.5">
											<Image
												src={getTeamLogoPath(team.team_name)}
												alt={team.team_name}
												fill
												className="object-contain"
												onError={(e) => {
													e.currentTarget.style.display = 'none';
												}}
											/>
										</div>
									)}
									<p className="text-sm font-semibold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.22)]">
										{team.team_name}
									</p>
									{isFavorite && (
										<span className="rounded-full border border-red-300/75 bg-red-500/30 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-red-100 shadow-[0_0_12px_rgba(248,113,113,0.5)]">
											Fav
										</span>
									)}
								</div>
								<p className="text-sm font-black tabular-nums text-white">
									{team.points}
								</p>
							</div>
							<div className="h-1.5 w-full overflow-hidden rounded-full bg-black/35">
								<div
									className="h-full rounded-full"
									style={{
										width: `${Math.max(15, ratio)}%`,
										background: `linear-gradient(90deg, ${hexToRgba(teamColor, 0.92)} 0%, ${hexToRgba(teamColor, 0.6)} 100%)`,
									}}
								/>
							</div>
						</div>
					);
				})}
			</div>
		</DashboardCard>
	);
}

export function UpcomingSessionsWidget({
	upcomingRaces,
	currentYear,
	formatDate,
}) {
	return (
		<DashboardCard
			title="Upcoming Sessions"
			subtitle="Next race weekends for the season"
		>
			<div className="flex max-h-[800px] flex-col gap-3 overflow-y-auto pr-1">
				{upcomingRaces.length === 0 && (
					<p className="text-sm text-gray-300">
						No upcoming sessions available.
					</p>
				)}
				{upcomingRaces.map((race) => (
					<div
						key={`${race.year || currentYear}-${race.round}`}
						className="group relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/30 px-5 py-4 transition-colors hover:border-white/20 hover:bg-black/40"
					>
						{getTrackImagePath(race) && (
							<div className="pointer-events-none absolute inset-0">
								<Image
									src={getTrackImagePath(race)}
									alt={`${race.event || race.race_name} track`}
									fill
									className="object-cover opacity-0 brightness-110 transition-all duration-300 group-hover:opacity-20"
									onError={(e) => {
										e.currentTarget.style.display = 'none';
									}}
								/>
							</div>
						)}
						<div className="relative z-10 flex w-full items-center justify-between gap-4">
							<div className="inline-flex min-w-0 items-center gap-4">
								{getCountryCode(race.country || race.circuit?.country) && (
									<div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/5">
										<Image
											src={`/images/flags/${getCountryCode(race.country || race.circuit?.country)}.png`}
											alt={race.country || race.circuit?.country || 'Flag'}
											fill
											className="object-cover"
											onError={(e) => {
												e.currentTarget.style.display = 'none';
											}}
										/>
									</div>
								)}
								<div className="min-w-0">
									<p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-red-400/80">
										Round {race.round}
									</p>
									<p className="mt-0.5 truncate text-lg font-bold text-white">
										{race.event || race.race_name}
									</p>
									<p className="mt-0.5 text-sm text-zinc-400">
										{formatDate(race.date)} •{' '}
										{race.country || race.circuit?.country}
									</p>
								</div>
							</div>
							<div className="inline-flex shrink-0 items-center gap-3">
								{getTrackImagePath(race) && (
									<div className="relative h-14 w-24 overflow-hidden rounded-lg border border-white/10 bg-black/30">
										<Image
											src={getTrackImagePath(race)}
											alt={`${race.event || race.race_name} track`}
											fill
											className="object-cover opacity-90 transition-all duration-300 group-hover:scale-105 group-hover:brightness-125"
											onError={(e) => {
												e.currentTarget.style.display = 'none';
											}}
										/>
									</div>
								)}
								<Link
									href="/schedule"
									target="_blank"
									rel="noreferrer"
									className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 text-zinc-400 transition-colors hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300"
								>
									<FaChevronRight className="text-xs" />
								</Link>
							</div>
						</div>
					</div>
				))}
			</div>
		</DashboardCard>
	);
}

export function QuickActionsWidget() {
	return (
		<DashboardCard
			title="Quick Actions"
			subtitle="Jump directly into workspaces"
		>
			<div className="space-y-2.5">
				<Link
					href="/track"
					className="group flex items-center justify-between rounded-xl border border-white/20 bg-black/45 px-4 py-3 transition-all hover:border-red-500/40 hover:bg-black/60"
				>
					<div className="inline-flex items-center gap-2">
						<FaWaveSquare className="text-red-500" />
						<span>Track Replay Workspace</span>
					</div>
					<span className="text-gray-500 group-hover:text-red-400">Open</span>
				</Link>
				<Link
					href="/predict"
					className="group flex items-center justify-between rounded-xl border border-white/20 bg-black/45 px-4 py-3 transition-all hover:border-red-500/40 hover:bg-black/60"
				>
					<div className="inline-flex items-center gap-2">
						<FaChartLine className="text-red-500" />
						<span>ML Prediction Desk</span>
					</div>
					<span className="text-gray-500 group-hover:text-red-400">Open</span>
				</Link>
				<Link
					href="/standings"
					className="group flex items-center justify-between rounded-xl border border-white/20 bg-black/45 px-4 py-3 transition-all hover:border-red-500/40 hover:bg-black/60"
				>
					<div className="inline-flex items-center gap-2">
						<FaTrophy className="text-red-500" />
						<span>Standings Monitor</span>
					</div>
					<span className="text-gray-500 group-hover:text-red-400">Open</span>
				</Link>
				<Link
					href="/strategy"
					className="group flex items-center justify-between rounded-xl border border-white/20 bg-black/45 px-4 py-3 transition-all hover:border-red-500/40 hover:bg-black/60"
				>
					<div className="inline-flex items-center gap-2">
						<FaBolt className="text-red-500" />
						<span>Strategy Simulator</span>
					</div>
					<span className="text-gray-500 group-hover:text-red-400">Open</span>
				</Link>
			</div>
		</DashboardCard>
	);
}

export function LastRaceWidget({ lastRace, formatDate }) {
	if (!lastRace) {
		return (
			<DashboardCard
				title="Last Result Snapshot"
				subtitle="Most recent podium"
			>
				<p className="text-gray-400">No recent race result found.</p>
			</DashboardCard>
		);
	}

	const podiumSource =
		Array.isArray(lastRace.podium) && lastRace.podium.length > 0 ?
			lastRace.podium
		: Array.isArray(lastRace.results) ? lastRace.results
		: [];
	const podium = podiumSource.slice(0, 3);

	return (
		<DashboardCard
			title="Last Result Snapshot"
			subtitle={`${lastRace.race_name} • ${formatDate(lastRace.date)}`}
			fitContent
			rightSlot={
				<div className="hidden items-center gap-2 rounded-full border border-red-400/35 bg-red-500/15 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-red-100 md:inline-flex">
					<FaTrophy className="text-red-400" /> Podium Finishers
				</div>
			}
		>
			<div className="md:hidden space-y-3">
				{podium.map((driver) => {
					const teamColor = getTeamColorHex(driver.team_name);
					return (
						<div
							key={driver.position}
							className="rounded-xl border border-white/20 px-4 py-3 backdrop-blur-sm"
							style={{
								background: `linear-gradient(135deg, ${hexToRgba(teamColor, 0.28)} 0%, rgba(10,10,10,0.75) 70%)`,
							}}
						>
							<div className="flex items-center gap-3">
								<span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">
									P{driver.position}
								</span>
								{getDriverImagePath(driver.driver_code) && (
									<div
										className="relative h-14 w-14 overflow-hidden rounded-full border border-white/20"
										style={{ backgroundColor: hexToRgba(teamColor, 0.35) }}
									>
										<Image
											src={getDriverImagePath(driver.driver_code)}
											alt={driver.driver_name}
											fill
											className="object-cover object-top"
										/>
									</div>
								)}
								<div>
									<p className="text-sm font-bold">{driver.driver_name}</p>
									<div className="mt-1 inline-flex items-center gap-2">
										{getTeamLogoPath(driver.team_name) && (
											<div className="relative h-5 w-5 overflow-hidden rounded-sm bg-white/10 p-0.5">
												<Image
													src={getTeamLogoPath(driver.team_name)}
													alt={driver.team_name}
													fill
													className="object-contain"
												/>
											</div>
										)}
										<p className="text-[11px] uppercase tracking-[0.12em] text-gray-200">
											{driver.team_name}
										</p>
									</div>
								</div>
							</div>
						</div>
					);
				})}
			</div>

			<div className="hidden items-end justify-center gap-6 md:flex">
				{[
					podium.find((d) => Number(d.position) === 2),
					podium.find((d) => Number(d.position) === 1),
					podium.find((d) => Number(d.position) === 3),
				]
					.filter(Boolean)
					.map((driver) => {
						const position = Number(driver.position);
						const teamColor = getTeamColorHex(driver.team_name);
						const heightClass =
							position === 1 ? 'h-72'
							: position === 2 ? 'h-62'
							: 'h-56';
						const marginTopClass =
							position === 1 ? 'mt-0'
							: position === 2 ? 'mt-8'
							: 'mt-12';

						return (
							<div
								key={driver.position}
								className={`w-[33%] min-w-64 ${marginTopClass}`}
							>
								<div
									className={`relative overflow-hidden rounded-2xl border border-white/20 px-4 py-4 ${heightClass}`}
									style={{
										background: `linear-gradient(180deg, ${hexToRgba(teamColor, 0.32)} 0%, rgba(8,8,8,0.84) 70%)`,
									}}
								>
									<div className="mb-2 flex items-center justify-between">
										<span
											className={`rounded-full border px-2 py-1 text-[10px] uppercase tracking-[0.12em] ${
												position === 1 ?
													'border-red-300/45 bg-red-500/18 text-red-100'
												: position === 2 ?
													'border-zinc-300/40 bg-zinc-300/15 text-zinc-100'
												:	'border-red-500/40 bg-red-600/15 text-red-200'
											}`}
										>
											P{position}
										</span>
										<span className="rounded-full border border-white/25 bg-black/35 px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-gray-100">
											+{getPodiumPoints(position)} pts
										</span>
									</div>

									<div className="flex h-full flex-col items-center justify-center text-center">
										{getDriverImagePath(driver.driver_code) && (
											<div
												className={`relative mb-3 overflow-hidden rounded-full border border-white/25 ${
													position === 1 ? 'h-32 w-32' : 'h-28 w-28'
												}`}
												style={{ backgroundColor: hexToRgba(teamColor, 0.4) }}
											>
												<Image
													src={getDriverImagePath(driver.driver_code)}
													alt={driver.driver_name}
													fill
													className="object-cover object-top"
												/>
											</div>
										)}
										<p className="text-base font-black text-white">
											{driver.driver_name}
										</p>
										<div className="my-1 mb-6 inline-flex items-center gap-2">
											{getTeamLogoPath(driver.team_name) && (
												<div className="relative h-5 w-5 overflow-hidden rounded-sm bg-white/10 p-0.5">
													<Image
														src={getTeamLogoPath(driver.team_name)}
														alt={driver.team_name}
														fill
														className="object-contain"
													/>
												</div>
											)}
											<p className="text-[11px] uppercase tracking-[0.12em] text-gray-100/90">
												{driver.team_name}
											</p>
										</div>
									</div>
								</div>
							</div>
						);
					})}
			</div>
			<Link
				href="/schedule"
				target="_blank"
				rel="noreferrer"
				className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-100 transition-colors hover:text-white"
			>
				Dive Into Weekend Timeline <FaChevronRight className="text-[11px]" />
			</Link>
		</DashboardCard>
	);
}

export function WeekendStatusWidget({ weekendBrief }) {
	const event = weekendBrief?.event;
	const sessions =
		Array.isArray(weekendBrief?.sessions) ? weekendBrief.sessions : [];
	const nextSession = sessions.find((session) => session.status === 'upcoming');
	const lastSession = weekendBrief?.last_completed_session;

	return (
		<DashboardCard
			title="Weekend Intel"
			subtitle="Current week race control"
			rightSlot={
				<span
					className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.12em] ${
						weekendBrief?.is_race_week ?
							'border-emerald-300/50 bg-emerald-400/20 text-emerald-100'
						:	'border-white/20 bg-white/8 text-gray-200'
					}`}
				>
					<FaBroadcastTower className="text-[10px]" />
					{weekendBrief?.is_race_week ? 'Race Week Live' : 'No Race This Week'}
				</span>
			}
		>
			{event ?
				<div className="space-y-3">
					<div className="rounded-xl border border-white/15 bg-black/40 p-4">
						<p className="text-[11px] uppercase tracking-[0.16em] text-gray-300">
							Round {event.round}
						</p>
						<p className="mt-1 text-xl font-black text-white">{event.event}</p>
						<p className="mt-1 inline-flex items-center gap-2 text-sm text-gray-200">
							<FaGlobe className="text-cyan-300" />
							{event.location}, {event.country}
						</p>
					</div>

					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						<div className="rounded-xl border border-white/15 bg-black/40 p-3">
							<p className="text-[10px] uppercase tracking-[0.14em] text-gray-400">
								Last Completed Session
							</p>
							<p className="mt-1 text-sm font-semibold text-white">
								{lastSession?.name || 'None yet'}
							</p>
							{lastSession?.start_utc && (
								<p className="mt-1 text-xs text-gray-300">
									{new Date(lastSession.start_utc).toLocaleString()}
								</p>
							)}
						</div>
						<div className="rounded-xl border border-white/15 bg-black/40 p-3">
							<p className="text-[10px] uppercase tracking-[0.14em] text-gray-400">
								Next Session
							</p>
							<p className="mt-1 text-sm font-semibold text-white">
								{nextSession?.name || 'Waiting for update'}
							</p>
							{nextSession?.start_utc && (
								<p className="mt-1 text-xs text-gray-300">
									{new Date(nextSession.start_utc).toLocaleString()}
								</p>
							)}
						</div>
					</div>
				</div>
			:	<p className="text-sm text-gray-300">
					No race weekend detected for this week.
				</p>
			}
		</DashboardCard>
	);
}

export function SessionResultsWidget({ weekendBrief }) {
	const sessionResults = weekendBrief?.session_results;
	const rows = Array.isArray(sessionResults?.rows) ? sessionResults.rows : [];
	const isQualifying = sessionResults?.session_type === 'qualifying';
	const title = sessionResults?.session_name || 'Session Results';

	return (
		<DashboardCard
			title="Last Session Results"
			subtitle={title}
			bodyClassName="space-y-3"
		>
			{rows.length === 0 ?
				<p className="text-sm text-gray-300">
					Session data is not available yet.
				</p>
			: isQualifying ?
				<div className="overflow-x-auto rounded-xl border border-white/15 bg-black/40">
					<table className="min-w-full text-sm">
						<thead className="text-[10px] uppercase tracking-[0.14em] text-gray-300">
							<tr>
								<th className="px-3 py-2 text-left">Pos</th>
								<th className="px-3 py-2 text-left">Driver</th>
								<th className="px-3 py-2 text-left">Q1</th>
								<th className="px-3 py-2 text-left">Q2</th>
								<th className="px-3 py-2 text-left">Q3</th>
								<th className="px-3 py-2 text-left">Gap</th>
							</tr>
						</thead>
						<tbody>
							{rows.slice(0, 20).map((row) => (
								<tr
									key={`${row.position}-${row.driver_code}`}
									className="border-t border-white/10 text-gray-100"
								>
									<td className="px-3 py-2 font-semibold">P{row.position}</td>
									<td className="px-3 py-2">
										<div className="inline-flex items-center gap-2">
											<span
												className="h-2 w-2 rounded-full"
												style={{ backgroundColor: row.team_color || '#6b7280' }}
											/>
											<span>{row.driver_name}</span>
										</div>
									</td>
									<td className="px-3 py-2 tabular-nums">{row.q1 || '—'}</td>
									<td className="px-3 py-2 tabular-nums">{row.q2 || '—'}</td>
									<td className="px-3 py-2 tabular-nums">{row.q3 || '—'}</td>
									<td className="px-3 py-2 tabular-nums text-gray-300">
										{row.gap_to_pole || '—'}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			:	<div className="overflow-x-auto rounded-xl border border-white/15 bg-black/40">
					<table className="min-w-full text-sm">
						<thead className="text-[10px] uppercase tracking-[0.14em] text-gray-300">
							<tr>
								<th className="px-3 py-2 text-left">Pos</th>
								<th className="px-3 py-2 text-left">Driver</th>
								<th className="px-3 py-2 text-left">Best Lap</th>
								<th className="px-3 py-2 text-left">Gap</th>
								<th className="px-3 py-2 text-left">Laps</th>
							</tr>
						</thead>
						<tbody>
							{rows.slice(0, 20).map((row) => (
								<tr
									key={`${row.position}-${row.driver_code}`}
									className="border-t border-white/10 text-gray-100"
								>
									<td className="px-3 py-2 font-semibold">P{row.position}</td>
									<td className="px-3 py-2">
										<div className="inline-flex items-center gap-2">
											<span
												className="h-2 w-2 rounded-full"
												style={{ backgroundColor: row.team_color || '#6b7280' }}
											/>
											<span>{row.driver_name}</span>
										</div>
									</td>
									<td className="px-3 py-2 tabular-nums">
										{row.best_lap || '—'}
									</td>
									<td className="px-3 py-2 tabular-nums text-gray-300">
										{row.gap_to_best || '—'}
									</td>
									<td className="px-3 py-2 tabular-nums text-gray-300">
										{row.lap_count || 0}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			}
		</DashboardCard>
	);
}

export function StartingGridWidget({ weekendBrief }) {
	const gridRows =
		Array.isArray(weekendBrief?.starting_grid) ?
			weekendBrief.starting_grid
		:	[];

	return (
		<DashboardCard
			title="Starting Grid"
			subtitle="Projected launch order"
			rightSlot={<FaFlagCheckered className="text-red-300" />}
		>
			{gridRows.length === 0 ?
				<p className="text-sm text-gray-300">
					Starting grid will appear after qualifying data is available.
				</p>
			:	<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					{gridRows.slice(0, 20).map((row) => {
						const isOdd = Number(row.grid_position) % 2 === 1;
						return (
							<div
								key={`${row.grid_position}-${row.driver_code}`}
								className="rounded-xl border border-white/15 p-3"
								style={{
									background: `linear-gradient(135deg, ${row.team_color || '#6b7280'}40 0%, rgba(6,6,6,0.86) 70%)`,
								}}
							>
								<div className="flex items-center justify-between gap-2">
									<div className="inline-flex items-center gap-2">
										<span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">
											P{row.grid_position}
										</span>
										<p className="text-sm font-semibold text-white">
											{row.driver_name}
										</p>
									</div>
									<span className="text-[10px] uppercase tracking-[0.12em] text-gray-200">
										{isOdd ? 'Left' : 'Right'} Side
									</span>
								</div>

								<div className="mt-3 flex items-center gap-3">
									{getDriverImagePath(row.driver_code) && (
										<div className="relative h-14 w-14 overflow-hidden rounded-full border border-white/20 bg-black/30">
											<Image
												src={getDriverImagePath(row.driver_code)}
												alt={row.driver_name}
												fill
												className="object-cover object-top"
												onError={(e) => {
													e.currentTarget.style.display = 'none';
												}}
											/>
										</div>
									)}
									<div className="min-w-0">
										<p className="truncate text-sm font-bold text-white">
											{row.team_name}
										</p>
										{getTeamLogoPath(row.team_name) && (
											<div className="relative mt-1 h-6 w-10 overflow-hidden rounded-sm border border-white/15 bg-white/10 p-1">
												<Image
													src={getTeamLogoPath(row.team_name)}
													alt={row.team_name}
													fill
													className="object-contain"
													onError={(e) => {
														e.currentTarget.style.display = 'none';
													}}
												/>
											</div>
										)}
									</div>
								</div>
							</div>
						);
					})}
				</div>
			}
		</DashboardCard>
	);
}

export function F1NewsWidget({ newsItems }) {
	const items = Array.isArray(newsItems) ? newsItems : [];
	const cardAccents = [
		'from-red-600/30 via-red-500/8 to-black/70',
		'from-cyan-500/28 via-cyan-400/8 to-black/70',
		'from-orange-500/28 via-amber-300/8 to-black/70',
		'from-blue-500/28 via-blue-300/8 to-black/70',
	];

	const formatPublishedAt = (value) => {
		if (!value) return null;
		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) return null;
		return parsed.toLocaleString('en-US', {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit',
		});
	};

	const getArticleHost = (link) => {
		if (!link) return 'News Feed';
		try {
			return new URL(link).hostname.replace(/^www\./, '');
		} catch {
			return 'News Feed';
		}
	};

	return (
		<DashboardCard>
			{items.length === 0 ?
				<div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-white/12 bg-black/30 px-6 py-10 text-center">
					<div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/12 bg-white/5">
						<FaNewspaper className="text-2xl text-red-200" />
					</div>
					<p className="text-base font-semibold text-white">
						No fresh headlines right now.
					</p>
					<p className="mt-2 max-w-md text-sm text-gray-400">
						When the feed updates, the latest Formula1.com stories will appear
						here with source metadata and article imagery when available.
					</p>
				</div>
			:	<div className="grid h-full grid-cols-1 gap-4 overflow-y-auto pr-1 md:grid-cols-2 xl:grid-cols-3 content-start">
					{items.map((item, index) => {
						const publishedLabel = formatPublishedAt(item.published_utc);
						return (
							<a
								key={`${item.link}-${index}`}
								href={item.link}
								target="_blank"
								rel="noreferrer"
								className="group/news flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-black/35 transition-all duration-300 hover:border-red-400/30 hover:bg-black/45 hover:shadow-[0_18px_40px_rgba(239,68,68,0.12)]"
							>
								<div className="relative h-56 overflow-hidden border-b border-white/10 md:h-60">
									<div
										className={`absolute inset-0 bg-linear-to-br ${cardAccents[index % cardAccents.length]}`}
									/>
									{item.image_url && (
										<Image
											src={item.image_url}
											alt={item.title || 'F1 news article image'}
											fill
											sizes="(min-width: 1280px) 26vw, (min-width: 768px) 42vw, 100vw"
											className="object-cover transition-transform duration-500 group-hover/news:scale-105"
											onError={(event) => {
												event.currentTarget.style.display = 'none';
											}}
										/>
									)}
									<div className="absolute inset-0 bg-linear-to-t from-black via-black/35 to-transparent" />
									{/* <div className="absolute left-4 bottom-4 right-4 flex items-start justify-between gap-3">
										<span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
											{item.source || 'Formula1.com'}
										</span>
										{publishedLabel && (
											<span className="rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[10px] font-medium text-gray-200 backdrop-blur-md">
												{publishedLabel}
											</span>
										)}
									</div> */}
									{/* <div className="absolute bottom-4 left-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-red-100">
										<FaNewspaper className="text-[10px]" />
										Paddock Dispatch
									</div> */}
								</div>

								<div className="flex flex-1 flex-col space-y-3 p-4">
									<h3 className="line-clamp-2 text-lg font-bold leading-tight text-white transition-colors group-hover/news:text-red-100">
										{item.title}
									</h3>
									<p className="line-clamp-4 text-sm leading-6 text-gray-300">
										{item.summary || 'Open the article for the full story.'}
									</p>
									<div className="mt-auto flex items-center justify-between gap-3 border-t border-white/8 pt-3">
										<span className="text-[11px] uppercase tracking-[0.14em] text-gray-500">
											{getArticleHost(item.link)}
										</span>
										<span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-400">
											Open Story
											<FaExternalLinkAlt className="text-[10px]" />
										</span>
									</div>
								</div>
							</a>
						);
					})}
				</div>
			}
		</DashboardCard>
	);
}

export function GeneratedRacesWidget({
	races = [],
	currentYear,
	onToggleSave,
}) {
	const generatedRaces = Array.isArray(races) ? races : [];
	const orderedRaces = generatedRaces.slice().sort((a, b) => {
		const favDelta =
			Number(Boolean(b.is_favorite)) - Number(Boolean(a.is_favorite));
		if (favDelta !== 0) return favDelta;
		return Number(b.round || 0) - Number(a.round || 0);
	});
	const savedCount = orderedRaces.filter((race) => race.is_favorite).length;
	const [expandedRaceKey, setExpandedRaceKey] = useState(null);
	const [podiumByRace, setPodiumByRace] = useState({});
	const [podiumLoadingKey, setPodiumLoadingKey] = useState(null);
	const [podiumErrorByRace, setPodiumErrorByRace] = useState({});

	const getRaceKey = (race) => `${race.year ?? currentYear}_${race.round}`;

	const handleSaveClick = (event, race) => {
		event.preventDefault();
		event.stopPropagation();
		onToggleSave?.(race);
	};

	const handlePodiumToggle = async (event, race) => {
		event.preventDefault();
		event.stopPropagation();

		const raceKey = getRaceKey(race);
		if (expandedRaceKey === raceKey) {
			setExpandedRaceKey(null);
			return;
		}

		setExpandedRaceKey(raceKey);
		if (Array.isArray(podiumByRace[raceKey])) return;

		setPodiumLoadingKey(raceKey);
		try {
			const snapshot = await getTelemetrySessionSnapshot({
				year: Number(race.year || currentYear),
				round: Number(race.round),
				session: 'race',
			});

			const sourceRows =
				Array.isArray(snapshot?.podium) ? snapshot.podium
				: Array.isArray(snapshot?.rows) ? snapshot.rows
				: [];

			const rows = sourceRows
				.slice()
				.filter(Boolean)
				.sort((a, b) => Number(a?.position || 99) - Number(b?.position || 99))
				.filter(
					(row) => Number(row?.position) >= 1 && Number(row?.position) <= 3
				)
				.slice(0, 3);

			setPodiumByRace((prev) => ({ ...prev, [raceKey]: rows }));
			setPodiumErrorByRace((prev) => ({ ...prev, [raceKey]: '' }));
		} catch {
			setPodiumByRace((prev) => ({ ...prev, [raceKey]: [] }));
			setPodiumErrorByRace((prev) => ({
				...prev,
				[raceKey]: 'Unable to load podium.',
			}));
		} finally {
			setPodiumLoadingKey((prev) => (prev === raceKey ? null : prev));
		}
	};

	return (
		<DashboardCard
			title="Generated Races"
			rightSlot={
				<span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-red-200">
					<FaStar className="text-[8px]" />
					{savedCount} Saved
				</span>
			}
		>
			{orderedRaces.length === 0 ?
				<div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
					<div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
						<FaProjectDiagram className="text-2xl text-gray-600" />
					</div>
					<p className="font-semibold text-gray-300">No generated races yet</p>
				</div>
			:	<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{orderedRaces.map((race, idx) => {
						const raceKey = getRaceKey(race);
						const flagCode = getCountryCode(
							race.country || race.circuit?.country
						);
						const hasData = race.has_data;
						const trackHref = `/track?year=${race.year ?? currentYear}&round=${race.round}`;
						const isFavorite = Boolean(race.is_favorite);
						const isExpanded = expandedRaceKey === raceKey;
						const isPodiumLoading = podiumLoadingKey === raceKey;
						const podiumRows =
							Array.isArray(podiumByRace[raceKey]) ? podiumByRace[raceKey] : [];
						const podiumError = podiumErrorByRace[raceKey];

						return (
							<div
								key={`${race.year}_${race.round}`}
								style={{ animationDelay: `${idx * 40}ms` }}
								className="space-y-2"
							>
								<Link
									href={trackHref}
									className="group/race-card animate-fade-in text-left rounded-xl border transition-all duration-300 relative overflow-hidden h-[130px] bg-black/90 backdrop-blur-3xl backdrop-brightness-90 bg-linear-to-r from-white/4 to-white/2 border-white/10 hover:border-green-500/40 hover:shadow-lg hover:shadow-green-500/5 cursor-pointer block"
								>
									{(flagCode || race.country === 'United Kingdom') && (
										<div className="absolute inset-y-0 right-0 w-[60%] pointer-events-none overflow-hidden rounded-r-xl">
											<Image
												src={`/images/flags/${flagCode || 'gbr'}.png`}
												alt={race.country || race.circuit?.country || 'Flag'}
												fill
												sizes="300px"
												className="object-cover object-center opacity-[0.12] group-hover/race-card:opacity-[0.45] transition-all duration-500 scale-105 group-hover/race-card:scale-110 brightness-75 group-hover/race-card:brightness-110"
												onError={(event) => {
													event.currentTarget.style.display = 'none';
												}}
											/>
											<div className="absolute inset-0 bg-linear-to-r from-[#0a0a0a] via-[#0a0a0a]/60 to-transparent" />
										</div>
									)}

									<div className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-xl transition-all duration-300 bg-green-500/50 group-hover/race-card:bg-green-400" />

									<div className="relative z-10 p-4 pl-5 h-full flex flex-col justify-between">
										<div>
											<div className="flex items-center justify-between mb-2">
												<span className="flex items-center gap-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
													<FaStar
														className={
															isFavorite ?
																'text-yellow-300 text-[8px]'
															:	'text-red-400/80 text-[8px]'
														}
													/>
													<span>R{String(race.round).padStart(2, '0')}</span>
												</span>
												<span className="text-[9px] font-bold bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full border border-green-500/20">
													Generated
												</span>
											</div>
											<h3 className="font-bold text-[13px] leading-tight text-white/90 group-hover/race-card:text-white transition-colors line-clamp-2">
												{race.event}
											</h3>
										</div>

										<div className="flex items-center justify-between">
											<div className="flex items-center gap-3 text-[10px] text-gray-500">
												<span className="flex items-center gap-1">
													<FaMapMarkerAlt className="text-[8px] text-gray-600" />
													{race.country || race.circuit?.country}
												</span>
												{race.date && (
													<>
														<span className="text-gray-700">•</span>
														<span>{race.date}</span>
													</>
												)}
											</div>
											<div className="flex items-center gap-1.5">
												<button
													type="button"
													onClick={(event) => handleSaveClick(event, race)}
													className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] transition-all ${
														isFavorite ?
															'border-yellow-500/30 bg-yellow-500/12 text-yellow-300'
														:	'border-white/10 bg-black/35 text-gray-400 hover:text-white'
													}`}
												>
													<FaStar className="text-[8px]" />
													{isFavorite ? 'Unsave' : 'Save'}
												</button>
												<button
													type="button"
													onClick={(event) => handlePodiumToggle(event, race)}
													className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] transition-all ${
														isExpanded ?
															'border-red-400/35 bg-red-500/15 text-red-200'
														:	'border-white/10 bg-black/35 text-gray-300 hover:text-white'
													}`}
												>
													<FaTrophy className="text-[8px]" />
													Podium Sneak
												</button>
											</div>
										</div>
									</div>
								</Link>

								{isExpanded && (
									<div className="rounded-xl border border-white/12 bg-black/55 p-3">
										{isPodiumLoading ?
											<p className="text-xs text-gray-300">Loading podium...</p>
										: podiumError ?
											<p className="text-xs text-red-200">{podiumError}</p>
										: podiumRows.length === 0 ?
											<p className="text-xs text-gray-300">
												No podium data for this race.
											</p>
										:	<div className="space-y-2">
												{podiumRows.map((row) => (
													<div
														key={`${raceKey}-${row.position}-${row.driver_code || row.driver_name}`}
														className="flex items-center justify-between rounded-lg border border-white/10 bg-black/45 px-2.5 py-2"
													>
														<div className="inline-flex items-center gap-2 min-w-0">
															<span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-gray-200">
																P{row.position}
															</span>
															{getDriverImagePath(row.driver_code) && (
																<div className="relative h-7 w-7 overflow-hidden rounded-full border border-white/20 bg-black/40">
																	<Image
																		src={getDriverImagePath(row.driver_code)}
																		alt={row.driver_name}
																		fill
																		className="object-cover object-top"
																		onError={(event) => {
																			event.currentTarget.style.display =
																				'none';
																		}}
																	/>
																</div>
															)}
															<div className="min-w-0">
																<p className="truncate text-xs font-semibold text-white">
																	{row.driver_name}
																</p>
																<p className="truncate text-[10px] text-gray-400">
																	{row.team_name}
																</p>
															</div>
														</div>
														{getTeamLogoPath(row.team_name) && (
															<div className="relative h-6 w-6 overflow-hidden rounded-sm border border-white/20 bg-black/40 p-0.5">
																<Image
																	src={getTeamLogoPath(row.team_name)}
																	alt={row.team_name}
																	fill
																	className="object-contain"
																	onError={(event) => {
																		event.currentTarget.style.display = 'none';
																	}}
																/>
															</div>
														)}
													</div>
												))}
											</div>
										}
									</div>
								)}
							</div>
						);
					})}
				</div>
			}
		</DashboardCard>
	);
}
