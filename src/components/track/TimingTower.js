'use client';

import Image from 'next/image';
import { FaChevronLeft, FaChevronRight, FaFlagCheckered, FaTimes } from 'react-icons/fa';

import { getTeamCode } from '@/components/schedule/scheduleHelpers';
import { COMPOUND_COLORS, COMPOUND_SHORT } from '@/components/strategy/constants';
import { ordinal, surname } from '@/lib/track/battles';

const TREND_ICON = { closing: '▼', opening: '▲', holding: '■' };
const TREND_CLASS = {
	closing: 'text-emerald-400',
	opening: 'text-rose-400',
	holding: 'text-gray-500',
};
const TREND_LABEL = {
	closing: 'gap closing',
	opening: 'gap opening',
	holding: 'gap holding',
};

const FLAG_STRIP = {
	SC: { label: 'SAFETY CAR', className: 'bg-yellow-400 text-black' },
	VSC: { label: 'VIRTUAL SAFETY CAR', className: 'bg-yellow-400 text-black' },
	Red: { label: 'RED FLAG', className: 'bg-red-600 text-white' },
	DoubleYellow: { label: 'DOUBLE YELLOW', className: 'bg-amber-400 text-black' },
	Yellow: { label: 'YELLOW FLAG', className: 'bg-yellow-300 text-black' },
};
const FLAG_PRIORITY = ['Red', 'SC', 'VSC', 'DoubleYellow', 'Yellow'];

// Logos that exist in public/images/teams; other teams (e.g. 2021 Alfa Romeo)
// get their team colour instead of a broken image.
const TEAM_LOGOS = new Set(['alp', 'ast', 'aud', 'cad', 'fer', 'haas', 'mcl', 'mer', 'rb', 'rbr', 'wil']);

const isNum = (v) => v != null && Number.isFinite(Number(v));

function formatGap(sec, digits = 1) {
	return isNum(sec) ? `+${Number(sec).toFixed(digits)}` : '';
}

function TeamMark({ team, color, size = 16 }) {
	const code = getTeamCode(team);
	const logo = TEAM_LOGOS.has(code) ? `/images/teams/${code}.png` : null;
	return (
		<span
			className="relative flex shrink-0 items-center justify-center"
			style={{ width: size + 4, height: size }}
		>
			{logo ?
				<Image
					src={logo}
					alt=""
					width={size}
					height={size}
					className="object-contain"
				/>
			:	<span
					className="block h-full w-1.5 rounded-sm"
					style={{ backgroundColor: color || '#888' }}
					aria-hidden="true"
				/>
			}
		</span>
	);
}

function Tyre({ compound }) {
	if (!compound) return <span className="w-3.5 shrink-0" />;
	const color = COMPOUND_COLORS[compound] || COMPOUND_COLORS.UNKNOWN;
	return (
		<span
			className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[8px] font-black leading-none"
			style={{ borderColor: color, color }}
			title={compound}
		>
			{COMPOUND_SHORT[compound] || '?'}
		</span>
	);
}

function TrendMark({ trend }) {
	if (!trend) return null;
	return (
		<span
			className={`text-xs leading-none ${TREND_CLASS[trend]}`}
			title={TREND_LABEL[trend]}
			aria-label={TREND_LABEL[trend]}
		>
			{TREND_ICON[trend]}
		</span>
	);
}

/** Interval cell of a normal row: gap, PIT, OUT or LEADER. */
function GapCell({ entry, gapMode, isLeader, inPit, stopped, isPreRace, lapsDown }) {
	if (entry.active === false) {
		return (
			<span className="text-[10px] font-black tracking-widest text-gray-500">
				{entry.status || 'OUT'}
			</span>
		);
	}
	if (stopped && !entry.finished) {
		return (
			<span className="animate-pulse rounded-sm bg-amber-400 px-1 text-[10px] font-black tracking-wider text-black">
				STOP
			</span>
		);
	}
	if (inPit && !entry.finished) {
		return (
			<span className="rounded-sm bg-white px-1 text-[10px] font-black tracking-wider text-black">
				PIT
			</span>
		);
	}
	if (isPreRace) return null;
	if (isLeader) {
		return (
			<span className="text-[10px] font-black tracking-widest text-gray-300">
				{entry.finished ? 'FIRST' : gapMode === 'leader' ? 'LEADER' : 'INTERVAL'}
			</span>
		);
	}
	if (entry.finished && lapsDown > 0 && gapMode === 'leader') {
		return (
			<span className="text-[11px] font-bold tabular-nums text-gray-100">
				+{lapsDown} LAP{lapsDown === 1 ? '' : 'S'}
			</span>
		);
	}
	const value = gapMode === 'leader' ? entry.gapLeader : entry.gapAhead;
	return (
		<span className="text-[12px] font-bold tabular-nums text-gray-100">
			{formatGap(value)}
		</span>
	);
}

/** One compact line of the tower. */
function TowerRow({
	entry,
	info,
	compound,
	gapMode,
	inPit,
	stopped,
	fastest,
	inOtherBattle,
	selected,
	isPreRace,
	lapsDown,
	onSelect,
}) {
	const retired = entry.active === false;
	return (
		<button
			type="button"
			onClick={() => onSelect?.(entry.abbr)}
			className={`group/row flex h-[26px] w-full items-center gap-1.5 pr-2 text-left transition-colors ${
				selected ? 'bg-white text-black'
				: retired ? 'text-gray-500 hover:bg-white/5'
				: 'text-white hover:bg-white/[0.06]'
			}`}
		>
			<span
				className={`flex h-full w-7 shrink-0 items-center justify-center text-[12px] font-black tabular-nums ${
					selected ? 'bg-black text-white' : 'text-white'
				}`}
			>
				{retired ? '' : entry.position}
			</span>
			<span
				className="h-4 w-[3px] shrink-0 rounded-full"
				style={{
					backgroundColor: retired ? '#3f3f46' : info?.color || '#888',
					boxShadow:
						inOtherBattle ? `0 0 0 1px rgba(251,191,36,0.6)` : undefined,
				}}
				aria-hidden="true"
			/>
			<span className="flex min-w-0 flex-1 items-center gap-1">
				<span
					className={`truncate text-[13px] font-black tracking-wide ${
						selected ? 'text-black' : ''
					}`}
				>
					{selected ? surname(info?.full_name, entry.abbr) : entry.abbr}
				</span>
				{fastest && (
					<span
						className="h-1.5 w-1.5 shrink-0 rounded-full bg-purple-500"
						title="Fastest lap"
					/>
				)}
				{inOtherBattle && !selected && (
					<span
						className="h-1 w-1 shrink-0 rounded-full bg-amber-400"
						title="In a battle"
					/>
				)}
			</span>
			<span className={`min-w-[3.25rem] text-right ${selected ? '[&_*]:text-black' : ''}`}>
				<GapCell
					entry={entry}
					gapMode={gapMode}
					isLeader={entry.position === 1}
					inPit={inPit}
					stopped={stopped}
					isPreRace={isPreRace}
					lapsDown={lapsDown}
				/>
			</span>
			{entry.finished && !retired ?
				<span className="flex w-3.5 shrink-0 justify-center" title="Finished">
					<FaFlagCheckered
						className={`text-[10px] ${selected ? 'text-black' : 'text-white'}`}
						aria-label="Finished"
					/>
				</span>
			:	<Tyre compound={retired ? null : compound} />}
		</button>
	);
}

/** A battling car: white name bar like the TV graphic. */
function BattleCarRow({ car, info, compound, selected, drs, onSelect }) {
	return (
		<button
			type="button"
			onClick={() => onSelect?.(car.abbr)}
			className={`flex h-8 w-full items-stretch text-left ${selected ? 'ring-2 ring-inset ring-red-500' : ''}`}
		>
			<span className="flex w-7 shrink-0 items-center justify-center bg-black text-[13px] font-black text-white tabular-nums">
				{car.position}
			</span>
			<span
				className="flex flex-1 items-center gap-1.5 bg-white px-2"
				style={{ boxShadow: `inset 3px 0 0 ${info?.color || '#888'}` }}
			>
				<TeamMark team={info?.team} color={info?.color} size={17} />
				<span className="truncate text-[14px] font-black tracking-wide text-black">
					{surname(info?.full_name, car.abbr)}
				</span>
				<span className="ml-auto flex items-center gap-1.5">
					{drs && (
						<span className="rounded-sm bg-emerald-500 px-1 text-[9px] font-black tracking-wider text-black">
							DRS
						</span>
					)}
					<Tyre compound={compound} />
				</span>
			</span>
		</button>
	);
}

/** Big interval between two battling cars, with trend and overtake odds of the last lap. */
function IntervalBlock({ interval, trend, odds, horizonLaps }) {
	const intense = isNum(interval) && interval <= 0.5;
	const pct = isNum(odds?.p_overtake) ? Math.round(odds.p_overtake * 100) : null;
	return (
		<div className={`px-3 py-1.5 ${intense ? 'bg-red-950/70' : 'bg-black/60'}`}>
			<div className="flex items-center justify-center gap-2">
				<span
					className={`text-[26px] font-black leading-none tracking-tight tabular-nums ${intense ? 'text-red-100' : 'text-white'}`}
				>
					{formatGap(interval, 3)}
				</span>
				<TrendMark trend={trend} />
			</div>
			{pct != null && (
				<div
					className="mt-1.5 flex items-center gap-2"
					title={`Model estimate of a pass within ${horizonLaps || 'the next few'} laps, as of lap ${odds.lap}`}
				>
					<span className="text-[8px] font-bold uppercase tracking-[0.18em] text-gray-400">
						Overtake <span className="text-gray-500">L{odds.lap}</span>
					</span>
					<span className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/10">
						<span
							className="absolute inset-y-0 left-0 rounded-full bg-red-500"
							style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
						/>
					</span>
					<span className="w-8 text-right text-[11px] font-black tabular-nums text-white">
						{pct}%
					</span>
				</div>
			)}
		</div>
	);
}

/** The picked battle, shown inline at its place in the order. */
function BattleBlock({
	train,
	trainIndex,
	trainCount,
	drivers,
	compoundFor,
	trendFor,
	drsFor,
	overtakeFor,
	horizonLaps,
	selectedDriver,
	onSelectDriver,
	onPrev,
	onNext,
}) {
	const intense = train.intensity === 'intense';
	return (
		<div className="my-1 border-y border-white/10">
			<div
				className={`flex items-center justify-between px-1 py-1 text-[12px] font-black tracking-wide text-white ${intense ? 'bg-red-600' : 'bg-neutral-900'}`}
				onMouseDown={(e) => e.stopPropagation()}
			>
				{trainCount > 1 ?
					<button
						type="button"
						onClick={onPrev}
						className="rounded p-1 text-white/70 hover:bg-white/15 hover:text-white"
						aria-label="Previous battle"
					>
						<FaChevronLeft className="text-[9px]" />
					</button>
				:	<span className="w-5" />}
				<span>
					BATTLE FOR {ordinal(train.position)}
					{trainCount > 1 && (
						<span className="ml-1.5 text-[9px] font-bold text-white/60">
							{trainIndex + 1}/{trainCount}
						</span>
					)}
				</span>
				{trainCount > 1 ?
					<button
						type="button"
						onClick={onNext}
						className="rounded p-1 text-white/70 hover:bg-white/15 hover:text-white"
						aria-label="Next battle"
					>
						<FaChevronRight className="text-[9px]" />
					</button>
				:	<span className="w-5" />}
			</div>
			{train.cars.map((car, i) => {
				const ahead = i > 0 ? train.cars[i - 1] : null;
				return (
					<div key={car.abbr}>
						{ahead && (
							<IntervalBlock
								interval={car.interval}
								trend={trendFor?.(ahead.abbr, car.abbr)}
								odds={overtakeFor?.(ahead.abbr, car.abbr)}
								horizonLaps={horizonLaps}
							/>
						)}
						<BattleCarRow
							car={car}
							info={drivers?.[car.abbr]}
							compound={compoundFor?.(car.abbr)}
							selected={car.abbr === selectedDriver}
							drs={ahead ? drsFor?.(car.interval) : false}
							onSelect={onSelectDriver}
						/>
					</div>
				);
			})}
		</div>
	);
}

/**
 * Broadcast-style timing tower: lap counter, race-control strip, the full
 * order, and the picked battle expanded at its place in the order.
 */
export default function TimingTower({
	lap,
	totalLaps,
	isPreRace,
	isFinished,
	board,
	drivers,
	flags,
	gapMode = 'interval',
	onGapModeChange,
	trains = [],
	activeBattle,
	trainIndex = 0,
	showBattle = true,
	compoundFor,
	trendFor,
	drsFor,
	overtakeFor,
	horizonLaps,
	isInPit,
	isStopped,
	fastestAbbr,
	selectedDriver,
	onSelectDriver,
	onPrevBattle,
	onNextBattle,
	onClose,
}) {
	const entries = board || [];
	const flagType = FLAG_PRIORITY.find((type) =>
		(flags || []).some((f) => f.type === type)
	);
	const flagStrip = flagType ? FLAG_STRIP[flagType] : null;

	const battle = showBattle ? activeBattle : null;
	const battleSet = new Set(battle?.drivers || []);
	const otherBattleDrivers = new Set(
		trains
			.filter((t) => t !== battle)
			.flatMap((t) => t.drivers)
	);

	const rows = [];
	let battlePlaced = false;
	for (const entry of entries) {
		if (battleSet.has(entry.abbr)) {
			if (!battlePlaced) {
				battlePlaced = true;
				rows.push(
					<BattleBlock
						key={`battle-${battle.key}`}
						train={battle}
						trainIndex={trainIndex}
						trainCount={trains.length}
						drivers={drivers}
						compoundFor={compoundFor}
						trendFor={trendFor}
						drsFor={drsFor}
						overtakeFor={overtakeFor}
						horizonLaps={horizonLaps}
						selectedDriver={selectedDriver}
						onSelectDriver={onSelectDriver}
						onPrev={onPrevBattle}
						onNext={onNextBattle}
					/>
				);
			}
			continue;
		}
		rows.push(
			<TowerRow
				key={entry.abbr}
				entry={entry}
				info={drivers?.[entry.abbr]}
				compound={compoundFor?.(entry.abbr)}
				gapMode={gapMode}
				inPit={isInPit?.(entry.abbr)}
				stopped={isStopped?.(entry.abbr)}
				fastest={fastestAbbr === entry.abbr}
				inOtherBattle={otherBattleDrivers.has(entry.abbr)}
				selected={entry.abbr === selectedDriver}
				isPreRace={isPreRace}
				lapsDown={totalLaps - (drivers?.[entry.abbr]?.laps_completed ?? totalLaps)}
				onSelect={onSelectDriver}
			/>
		);
	}

	return (
		<div className="group/tower flex max-h-full w-[244px] flex-col overflow-hidden rounded-md border border-white/10 bg-black/80 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-md">
			{/* Header */}
			<div className="relative shrink-0 border-b border-white/10 px-3 pb-1.5 pt-2">
				<div className="flex items-end justify-between">
					<div className="text-[10px] font-black tracking-tight">
						<span className="text-white">Formula</span>
						<span className="text-red-500">Hub</span>
					</div>
					<div className="text-[17px] font-black leading-none tracking-wide text-white">
						{isPreRace ?
							'GRID'
						: isFinished ?
							'FINISH'
						:	<>
								LAP <span className="tabular-nums">{lap}</span>
								<span className="text-gray-500">/{totalLaps}</span>
							</>
						}
					</div>
				</div>
				{onGapModeChange && !isPreRace && (
					<div
						className="mt-1.5 flex gap-px overflow-hidden rounded-sm bg-white/10 text-[8px] font-black uppercase tracking-[0.18em]"
						onMouseDown={(e) => e.stopPropagation()}
					>
						{[
							['interval', 'Interval'],
							['leader', 'Leader'],
						].map(([mode, label]) => (
							<button
								key={mode}
								type="button"
								onClick={() => onGapModeChange(mode)}
								className={`flex-1 py-0.5 transition-colors ${
									gapMode === mode ?
										'bg-white text-black'
									:	'bg-black/60 text-gray-400 hover:text-white'
								}`}
							>
								{label}
							</button>
						))}
					</div>
				)}
				{onClose && (
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							onClose();
						}}
						onMouseDown={(e) => e.stopPropagation()}
						className="absolute -right-0 -top-0 flex h-5 w-5 items-center justify-center rounded-bl-md text-gray-400 opacity-0 transition-opacity hover:bg-white/10 hover:text-white group-hover/tower:opacity-100"
						aria-label="Hide timing tower"
					>
						<FaTimes className="text-[8px]" />
					</button>
				)}
			</div>

			{flagStrip && (
				<div
					className={`shrink-0 py-1 text-center text-[11px] font-black tracking-[0.16em] ${flagStrip.className}`}
				>
					{flagStrip.label}
				</div>
			)}

			{/* Order */}
			<div
				className="min-h-0 flex-1 overflow-y-auto py-1 [scrollbar-width:thin]"
				onMouseDown={(e) => e.stopPropagation()}
			>
				{rows}
			</div>
		</div>
	);
}
