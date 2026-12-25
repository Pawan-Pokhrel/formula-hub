'use client';

import { flagWords, describe } from '@/lib/race/words';
import { SPEEDS } from '@/lib/race/clock';
import { clockTime } from '@/lib/race/names';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FaBackward, FaForward, FaPause, FaPlay, FaRedo, FaStepBackward, FaStepForward } from 'react-icons/fa';
import { useClock, useRace, useSecond } from './RaceProvider';

const FLAG_PAINT = { Red: 'var(--color-flag-red)', SC: 'var(--color-flag-sc)', VSC: 'var(--color-flag-sc)', DoubleYellow: 'var(--color-flag-yellow)', Yellow: 'var(--color-flag-yellow)' };
const NEUTRAL = ['Red', 'SC', 'VSC'];
const STEP = 5;

/** The moves of the player, for its buttons and for the keyboard. */
export function usePlayerActions() {
	const { race, clock } = useRace();
	return useMemo(() => {
		const lapStart = (lap) => Math.ceil(race.lapStarts[lap - 1] ?? 0);
		const toLap = (lap) => clock.seek(lapStart(Math.max(1, Math.min(race.totalLaps, lap))));
		return {
			toLap,
			step: (seconds) => clock.seek(clock.time + seconds),
			/** From the last lap to the finish. */
			nextLap: () => {
				const lap = race.lapAt(clock.time);
				if (lap < race.totalLaps) toLap(lap + 1);
				else clock.seek(race.end);
			},
			/** Back to the start of this lap, or to the one before when we are already there. */
			previousLap: () => {
				const lap = race.lapAt(clock.time);
				toLap(clock.time - lapStart(lap) > 3 ? lap : lap - 1);
			},
			/** A few seconds before the next or the last key moment, so you see it happen. */
			moment: (way) => {
				const now = clock.time;
				const lead = (event) => Math.max(0, event.t - 8);
				const next = way > 0 ? race.moments.find((event) => lead(event) > now + 1) : race.moments.findLast((event) => lead(event) < now - 3);
				if (next) clock.seek(lead(next));
				return next;
			},
			lastLap: () => {
				toLap(race.totalLaps);
				clock.play();
			},
		};
	}, [race, clock]);
}

function Round({ label, onClick, children, className = '', big = false }) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-label={label}
			title={label}
			className={`press grid shrink-0 place-items-center rounded-full transition-colors ${
				big ? 'h-13 w-13 bg-red text-lg text-white shadow-[0_0_24px_rgba(225,6,0,0.55)] hover:bg-[#f31a13]' : 'h-11 w-11 text-[15px] text-white/80 hover:bg-white/12 hover:text-white'
			} ${className}`}
		>
			{children}
		</button>
	);
}

/** The race as a line: laps, flags, the chosen car's stops and key moments, up to now. */
function Scrubber() {
	const { race, clock, car, showResults } = useRace();
	const second = useSecond();
	const waiting = useClock((now) => now.waiting);
	const { end, totalLaps } = race;
	const share = (at) => `${(Math.min(at, end) / end) * 100}%`;
	const known = showResults ? end : second;
	const lap = race.lapAt(second);

	return (
		<div className="relative h-11 w-full touch-none">
			{/* The handle's middle runs from 9 px in to 9 px before the end; so does the line. */}
			<div className="absolute inset-y-0 right-[9px] left-[9px]">
			<div aria-hidden className="absolute inset-x-0 top-[17px] h-2 overflow-hidden rounded-full bg-white/14">
				{race.loadedRanges().map(([from, to]) => (
					<span key={from} className="absolute inset-y-0 bg-white/12" style={{ left: share(from), width: share(Math.min(to, end) - from) }} />
				))}
				<span className="absolute inset-y-0 left-0 bg-red" style={{ width: share(second) }} />
				{race.flags
					.filter((flag) => NEUTRAL.includes(flag.type) && flag.from <= known)
					.map((flag) => (
						<span key={flag.type + flag.from} className="absolute inset-y-0" style={{ left: share(flag.from), width: `max(3px, ${share(Math.min(flag.to, known) - flag.from)})`, background: FLAG_PAINT[flag.type] }} />
					))}
			</div>
			<LapNumbers race={race} />
			{race.stops
				.filter((stop) => stop.car === car && stop.from <= known)
				.map((stop) => (
					<span key={stop.from} aria-hidden className="absolute top-[13px] h-4 w-1 -translate-x-1/2 rounded-full bg-white" style={{ left: share(stop.from) }} />
				))}
			</div>
			<input
				type="range"
				min={0}
				max={end}
				step={1}
				value={second}
				onChange={(event) => clock.seek(event.target.value)}
				aria-label="Race time"
				aria-valuetext={`Lap ${lap} of ${totalLaps}, ${clockTime(second)}${waiting ? ', loading' : ''}`}
				className="scrubber absolute inset-x-0 top-0 h-11 w-full"
			/>
			<div className="absolute top-0 right-[9px] left-[9px]">
				<Moments race={race} clock={clock} count={race.moments.filter((event) => event.t <= known).length} />
			</div>
		</div>
	);
}

const LapNumbers = ({ race }) => {
	const every = race.totalLaps > 60 ? 10 : 5;
	return Array.from({ length: Math.floor(race.totalLaps / every) }, (_, i) => (i + 1) * every).map((lap) => (
		<span key={lap} aria-hidden className="absolute top-[27px] -translate-x-1/2 text-xs text-white/60 tabular-nums" style={{ left: `${((race.lapStarts[lap - 1] ?? 0) / race.end) * 100}%` }}>
			{lap}
		</span>
	));
};

const Moments = ({ race, clock, count }) =>
	race.moments.slice(0, count).map((event) => {
		const { title } = describe(event, race);
		return (
			<button
				key={`${event.kind}-${event.t}`}
				type="button"
				tabIndex={-1}
				title={`Lap ${event.lap}: ${title}`}
				aria-label={`Go to lap ${event.lap}: ${title}`}
				onClick={() => clock.seek(Math.max(0, event.t - 8))}
				className="group absolute top-0 grid h-4 w-4 -translate-x-1/2 place-items-center"
				style={{ left: `${(Math.min(event.t, race.end) / race.end) * 100}%` }}
			>
				<span className="h-2 w-2 rotate-45 rounded-[2px] bg-gold transition-[scale] group-hover:scale-150" />
			</button>
		);
	});

function Speed() {
	const { clock } = useRace();
	const speed = useClock((now) => now.speed);
	const [open, setOpen] = useState(false);
	const box = useRef(null);
	useEffect(() => {
		if (!open) return undefined;
		const close = (event) => !box.current?.contains(event.target) && setOpen(false);
		document.addEventListener('pointerdown', close);
		return () => document.removeEventListener('pointerdown', close);
	}, [open]);
	const pick = (value) => {
		clock.setSpeed(value);
		setOpen(false);
	};
	const choices = (small) =>
		SPEEDS.map((value) => (
			<button
				key={value}
				type="button"
				role="radio"
				aria-checked={value === speed}
				onClick={() => pick(value)}
				className={`text-[13px] font-semibold tabular-nums transition-colors ${small ? 'h-9 min-w-10 rounded-lg px-2' : 'h-11 w-full rounded-xl px-5'} ${value === speed ? 'bg-white text-black' : 'text-white/80 hover:bg-white/12 hover:text-white'}`}
			>
				{value}×
			</button>
		));
	return (
		<>
			<div role="radiogroup" aria-label="Speed" className="hidden rounded-xl border border-white/12 bg-white/5 p-0.5 min-[1180px]:flex">
				{choices(true)}
			</div>
			<div ref={box} className="relative min-[1180px]:hidden" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
				<button type="button" aria-expanded={open} aria-label={`Speed, ${speed} times`} onClick={() => setOpen(!open)} className="h-11 min-w-11 rounded-full border border-white/20 bg-white/8 px-3 text-sm font-bold tabular-nums">
					{speed}×
				</button>
				{open && (
					<div role="radiogroup" aria-label="Speed" className="menu-in absolute right-0 bottom-13 z-30 rounded-2xl border border-white/15 bg-[#121216] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
						{choices(false)}
					</div>
				)}
			</div>
		</>
	);
}

/** Lap counter that is also "go to lap". */
export function LapBox({ id = 'player-lap', className = '' }) {
	const { race } = useRace();
	const second = useSecond();
	const { toLap } = usePlayerActions();
	const [typed, setTyped] = useState(null);
	const lap = race.lapAt(second);
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				if (Number(typed) >= 1) toLap(Number(typed));
				setTyped(null);
				event.target.querySelector('input').blur();
			}}
			className={`flex items-baseline gap-1.5 text-[15px] font-semibold whitespace-nowrap ${className}`}
		>
			<label htmlFor={id} className="text-text-2">Lap</label>
			<input
				id={id}
				inputMode="numeric"
				autoComplete="off"
				value={typed ?? lap}
				onFocus={(event) => event.target.select()}
				onChange={(event) => setTyped(event.target.value.replace(/\D/g, '').slice(0, 2))}
				onBlur={() => setTyped(null)}
				title="Type a lap and press Enter"
				className="h-9 w-11 rounded-lg border border-white/15 bg-white/8 text-center text-lg font-extrabold tabular-nums hover:border-white/40"
			/>
			<span className="text-text-2 tabular-nums">of {race.totalLaps}</span>
		</form>
	);
}

/** Play, speed, laps and the line of the race. The same on Replay, Strategy and Forecast. */
export default function Player({ children, className = '' }) {
	const { race, clock } = useRace();
	const second = useSecond();
	const playing = useClock((now) => now.playing);
	const waiting = useClock((now) => now.waiting);
	const actions = usePlayerActions();
	const flag = race.flagsAt(second).find((one) => NEUTRAL.includes(one.type));
	return (
		<section aria-label="Player" className={`player border-t border-white/12 bg-[#0b0b0e] px-4 pt-1 pb-2 lg:px-5 ${className}`}>
			<Scrubber />
			<div className="flex items-center gap-1 lg:gap-2">
				<Round label="Back to the start" onClick={() => clock.seek(0)} className="max-sm:hidden"><FaRedo aria-hidden className="-scale-x-100" /></Round>
				<Round label="Previous lap" onClick={actions.previousLap}><FaStepBackward aria-hidden /></Round>
				<Round label={`Back ${STEP} seconds`} onClick={() => actions.step(-STEP)}><FaBackward aria-hidden /></Round>
				<Round big label={playing ? 'Pause' : 'Play'} onClick={clock.toggle}>
					{waiting && playing ?
						<span aria-hidden className="h-5 w-5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
					: playing ?
						<FaPause aria-hidden />
					:	<FaPlay aria-hidden className="translate-x-0.5" />}
				</Round>
				<Round label={`Forward ${STEP} seconds`} onClick={() => actions.step(STEP)}><FaForward aria-hidden /></Round>
				<Round label="Next lap" onClick={actions.nextLap}><FaStepForward aria-hidden /></Round>
				<div className="ml-1 max-sm:hidden lg:ml-4">
					<LapBox />
				</div>
				<p className="ml-3 text-[15px] text-text-2 tabular-nums max-lg:hidden">{clockTime(second)}</p>
				{flag && <p className="ml-3 rounded-md px-2 py-0.5 text-[13px] font-bold whitespace-nowrap text-black max-[1439px]:hidden" style={{ background: FLAG_PAINT[flag.type] }}>{flagWords(flag.type)}</p>}
				<div className="ml-auto flex items-center gap-2">
					{children}
					<Speed />
				</div>
			</div>
		</section>
	);
}
