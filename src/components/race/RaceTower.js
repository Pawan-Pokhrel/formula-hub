'use client';

import Tower from '@/components/ui/Tower';
import TyreRing from '@/components/ui/TyreRing';
import { aidAt, trendOf } from '@/lib/race/fights';
import { gapText, ordinal } from '@/lib/race/names';
import { getTeamLogoPath } from '@/lib/teams';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { FaCaretDown, FaCaretUp, FaChevronLeft, FaChevronRight, FaCrown, FaFlagCheckered } from 'react-icons/fa';

export const MODES = [
	{ value: 'interval', label: 'Interval', title: 'Gap to the car ahead' },
	{ value: 'leader', label: 'Leader', title: 'Gap to the leader' },
	{ value: 'tyre', label: 'Tyre age', title: 'Laps on this set of tyres' },
	{ value: 'places', label: 'Places', title: 'Places gained since the start' },
];
/** Kept free for an open battle, so the rows don't change size when one starts. */
const BATTLE_ROOM = 98;
const HEAD_ROOM = 34;
const GAP_ROOM = 42;
const GAP_AND_ODDS_ROOM = 64;
const TREND = {
	closing: ['Closing', 'text-emerald-300', FaCaretDown],
	opening: ['Opening', 'text-rose-300', FaCaretUp],
};

const Badge = ({ className, children }) => <span className={`rounded-[4px] px-1.5 text-xs leading-[18px] font-bold ${className}`}>{children}</span>;

/** The figure at the end of a row, for the chosen mode. */
function Figure({ row, mode, race, second, started }) {
	if (!row.active) return <span className="text-xs font-semibold">{row.status === 'DSQ' ? 'DSQ' : 'Out'}</span>;
	if (!row.finished && race.inPit(row.id, second)) return <Badge className="bg-white text-black">PIT</Badge>;
	const standing = race.incidents.some((one) => one.kind === 'stopped' && one.car === row.id && second >= one.t && second <= one.until);
	if (standing && !row.finished) return <Badge className="bg-amber-300 text-black">STOP</Badge>;
	if (!started) return null;
	if (mode === 'tyre') {
		const age = race.tyreOn(row.id, race.lapOf(row, second))?.age;
		return age === null || age === undefined ? '–' : `${age} ${age === 1 ? 'lap' : 'laps'}`;
	}
	if (mode === 'places') {
		if (!row.gained) return <span className="opacity-60">0</span>;
		const up = row.gained > 0;
		const Icon = up ? FaCaretUp : FaCaretDown;
		return (
			<span className={`inline-flex items-center gap-0.5 ${up ? 'text-emerald-300' : 'text-rose-300'}`}>
				<Icon aria-hidden />
				<span className="sr-only">{up ? 'Gained' : 'Lost'}</span>
				{Math.abs(row.gained)}
			</span>
		);
	}
	if (row.position === 1) {
		return (
			<span className="inline-flex items-center gap-1.5 align-middle text-xs font-semibold">
				<FaCrown aria-hidden className="text-gold" /> {row.finished ? 'Winner' : mode === 'leader' ? 'Leader' : 'Interval'}
			</span>
		);
	}
	const down = race.totalLaps - race.drivers[row.id].lapsDone;
	if (row.finished && down > 0 && mode === 'leader') return `+${down} ${down === 1 ? 'lap' : 'laps'}`;
	return gapText(mode === 'leader' ? row.gapLeader : row.gapAhead, row.finished ? 3 : 1);
}

/** The gap between two cars in a battle: how big, which way it is going, and the odds. */
function BattleGap({ race, second, ahead, behind, interval, odds }) {
	const trend = TREND[trendOf(race, ahead, behind, second)];
	const Icon = trend?.[2];
	return (
		<div className={`flex h-full flex-col justify-center gap-1 px-3 ${interval <= 0.5 ? 'bg-[#4a0d0b]' : 'bg-black/70'}`}>
			<p className="flex items-center justify-center gap-2 text-[22px] leading-none font-extrabold tracking-tight tabular-nums">
				{gapText(interval, 3)}
				{trend && (
					<span className={`inline-flex items-center text-xs font-semibold tracking-normal ${trend[1]}`}>
						<Icon aria-hidden /> {trend[0]}
					</span>
				)}
			</p>
			{odds && (
				<p className="flex items-center gap-2 text-xs text-white/75" title={`The model's chance of a pass within ${race.oddsHorizon} laps, worked out after lap ${odds.lap}`}>
					Pass, lap {odds.lap}
					<span aria-hidden className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
						<span className="absolute inset-y-0 left-0 rounded-full bg-red" style={{ width: `${Math.max(3, odds.chance)}%` }} />
					</span>
					<span className="font-bold text-white tabular-nums">{Math.round(odds.chance)}%</span>
				</p>
			)}
		</div>
	);
}

/**
 * The order of the race, with one battle opened at its place in it. Used by Replay and Strategy;
 * `large` gives rows a finger can hit.
 */
export default function RaceTower({ race, board, second, mode, car, onChoose, battle, battleAt = 0, battles = 0, onBattle, fast = false, jump, large = false }) {
	const box = useRef(null);
	const [fit, setFit] = useState(28);
	const started = second > 0;
	const cars = board.length;

	useEffect(() => {
		if (large) return undefined;
		const watcher = new ResizeObserver(([entry]) => setFit(Math.max(26, Math.min(34, Math.floor((entry.contentRect.height - BATTLE_ROOM) / cars)))));
		watcher.observe(box.current);
		return () => watcher.disconnect();
	}, [large, cars]);
	const rowHeight = large ? 44 : fit;

	const first = battle ? board.findIndex((row) => row.id === battle.drivers[0]) : -1;
	const fighting = first >= 0 && battle.drivers.every((id, i) => board[first + i]?.id === id) ? battle : null;
	const oddsFor = (i) => race.odds(fighting.drivers[i], fighting.drivers[i - 1], second);
	const gaps = fighting && Object.fromEntries(fighting.drivers.map((id, i) => [first + i, i === 0 ? HEAD_ROOM : oddsFor(i) ? GAP_AND_ODDS_ROOM : GAP_ROOM]));
	const quickest = race.fastest(second)?.car;

	return (
		<div ref={box} className={large ? '' : 'h-full overflow-x-hidden overflow-y-auto'}>
			<Tower
				rows={board}
				rowHeight={rowHeight}
				label="Race order"
				still={fast}
				jump={jump}
				gaps={gaps}
				between={
					fighting &&
					((index) => {
						const i = index - first;
						if (i > 0) return <BattleGap race={race} second={second} ahead={fighting.drivers[i - 1]} behind={fighting.drivers[i]} interval={fighting.cars[i].interval} odds={oddsFor(i)} />;
						return (
							<div className={`flex h-full items-center justify-between px-1 text-[13px] font-bold ${fighting.intensity === 'intense' ? 'bg-red' : 'bg-[#1d1d22]'}`}>
								{battles > 1 ?
									<button type="button" onClick={() => onBattle(-1)} aria-label="Previous battle" className="grid h-8 w-8 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white">
										<FaChevronLeft aria-hidden className="text-[11px]" />
									</button>
								:	<span />}
								<span>
									Battle for {ordinal(fighting.position)}
									{battles > 1 && <span className="ml-2 font-medium text-white">{battleAt + 1} of {battles}</span>}
								</span>
								{battles > 1 ?
									<button type="button" onClick={() => onBattle(1)} aria-label="Next battle" className="grid h-8 w-8 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white">
										<FaChevronRight aria-hidden className="text-[11px]" />
									</button>
								:	<span />}
							</div>
						);
					})
				}
			>
				{(row) => {
					const driver = race.drivers[row.id];
					const on = row.id === car;
					const inBattle = Boolean(fighting?.drivers.includes(row.id));
					const light = on || inBattle;
					const tyre = started || !row.active ? race.tyreOn(row.id, race.lapOf(row, second)) : race.tyreOn(row.id, 1);
					const aid = inBattle && fighting.drivers[0] !== row.id ? aidAt(race, second, row.gapAhead) : null;
					const logo = inBattle ? getTeamLogoPath(driver.teamId) : null;
					return (
						<button
							type="button"
							onClick={() => onChoose(row.id)}
							aria-pressed={on}
							title={`${driver.name}, ${driver.team}`}
							className={`flex h-full w-full items-center gap-2 pr-2.5 text-left text-[13px] font-bold ${
								on ? 'bg-white text-black'
								: inBattle ? 'bg-[#e9e9ec] text-black hover:bg-white'
								: row.active ? 'text-white hover:bg-white/10'
								: 'text-white/60 hover:bg-white/5'
							}`}
						>
							<span className={`tower-place grid h-full w-8 shrink-0 place-items-center tabular-nums ${light ? 'bg-black text-white' : ''}`}>{row.active ? row.position : '–'}</span>
							<span aria-hidden className="h-[62%] w-1 shrink-0 rounded-full" style={{ background: driver.color, opacity: row.active ? 1 : 0.4 }} />
							{logo && <Image src={logo} alt="" width={16} height={16} className="h-4 w-4 shrink-0 object-contain" />}
							<span className="min-w-0 flex-1 truncate">
								{light || large ? driver.surname : <><span aria-hidden>{row.id}</span><span className="sr-only">{driver.name}</span></>}
							</span>
							{quickest === row.id && <span title="Fastest lap" className="rounded-[4px] bg-[#7a2bd0] px-1 text-[11px] leading-4 font-bold text-white">FL</span>}
							{aid && <span title={aid.title} className="rounded-[4px] bg-emerald-600 px-1.5 text-[11px] leading-[17px] font-bold whitespace-nowrap text-white">{aid.label}</span>}
							{!(aid && !large) && (
								<span className={`shrink-0 text-right tabular-nums ${light ? '[&_*]:text-current' : ''}`}>
									<Figure row={row} mode={mode} race={race} second={second} started={started} />
								</span>
							)}
							{row.finished ?
								<FaFlagCheckered role="img" aria-label="Finished" className="w-[18px] shrink-0 text-xs" />
							: row.active && tyre ?
								<TyreRing compound={tyre.compound} size={18} />
							:	<span className="w-[18px] shrink-0" />}
						</button>
					);
				}}
			</Tower>
		</div>
	);
}

/** Interval, leader, tyre age or places: one row of small choices above the tower. */
export function TowerModes({ mode, onMode, large = false }) {
	return (
		<div role="radiogroup" aria-label="What the tower shows" className="flex gap-px overflow-hidden rounded-lg bg-white/12">
			{MODES.map((item) => (
				<button
					key={item.value}
					type="button"
					role="radio"
					aria-checked={mode === item.value}
					title={item.title}
					onClick={() => onMode(item.value)}
					className={`${large ? 'h-11 text-[13px]' : 'h-8 text-xs'} flex-1 px-1 font-semibold whitespace-nowrap transition-colors ${mode === item.value ? 'bg-white text-black' : 'bg-black/60 text-white/75 hover:text-white'}`}
				>
					{item.label}
				</button>
			))}
		</div>
	);
}
