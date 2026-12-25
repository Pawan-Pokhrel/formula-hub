'use client';

import Circuit from '@/components/ui/Circuit';
import { useEffect, useState } from 'react';
import { FaPause, FaPlay, FaStepBackward, FaStepForward } from 'react-icons/fa';

const STEP_MS = 750;
const BUTTON = 'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/8 text-sm hover:bg-white/16 disabled:opacity-40';

/** Moves the championship to any round, or plays it from the first to the last. */
export default function RoundSlider({ rounds, at, onChange, leaders }) {
	const [playing, setPlaying] = useState(false);
	const index = rounds.findIndex((round) => round.round === at);
	const race = rounds[index];
	const last = rounds.length - 1;
	const running = playing && index < last;

	useEffect(() => {
		if (!running) return undefined;
		const timer = setTimeout(() => onChange(rounds[index + 1].round), STEP_MS);
		return () => clearTimeout(timer);
	}, [running, index, rounds, onChange]);

	const go = (to) => {
		setPlaying(false);
		onChange(rounds[Math.max(0, Math.min(last, to))].round);
	};
	const play = () => {
		if (running) return setPlaying(false);
		if (index === last) onChange(rounds[0].round);
		return setPlaying(true);
	};

	return (
		<div className="panel flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 md:flex-nowrap md:px-6">
			<div className="flex min-w-0 flex-1 items-center gap-3 md:w-80 md:flex-none">
				{race.circuit_id && (
					<span className="grid h-14 w-14 shrink-0 place-items-center text-white max-sm:hidden">
						<Circuit key={race.circuit_id} race={race.circuit_id} className="h-12 w-12" weight={4} />
					</span>
				)}
				<div className="min-w-0">
					<p className="text-[13px] text-text-2 tabular-nums">
						After round {race.round} of {rounds.at(-1).round}
					</p>
					<p className="truncate text-lg font-bold">{race.race_name}</p>
				</div>
			</div>
			<div className="order-3 min-w-0 basis-full md:order-none md:flex-1 md:basis-0">
				<input
					type="range"
					aria-label="Round"
					aria-valuetext={`Round ${race.round}, ${race.race_name}`}
					min={0}
					max={last}
					value={index}
					onChange={(event) => go(Number(event.target.value))}
					className="range block"
					style={{ '--p': `${last ? (index / last) * 100 : 100}%` }}
				/>
				<div aria-hidden className="-mt-2 flex h-1.5 gap-px overflow-hidden rounded-full" title="Who led after each round">
					{leaders.map((color, i) => (
						<span key={rounds[i].round} className="flex-1" style={{ background: color, opacity: i <= index ? 1 : 0.25 }} />
					))}
				</div>
				<p className="mt-1.5 text-xs text-text-2">The strip shows whose team led after each round.</p>
			</div>
			<div className="ml-auto flex gap-2">
				<button type="button" aria-label="Previous round" className={BUTTON} disabled={index === 0} onClick={() => go(index - 1)}>
					<FaStepBackward aria-hidden />
				</button>
				<button type="button" aria-label={running ? 'Pause' : 'Play the season'} onClick={play} className="grid h-11 w-11 place-items-center rounded-full bg-red shadow-[0_0_22px_rgb(225_6_0/0.55)] hover:bg-[#f31a13]">
					{running ? <FaPause aria-hidden /> : <FaPlay aria-hidden className="ml-0.5" />}
				</button>
				<button type="button" aria-label="Next round" className={BUTTON} disabled={index === last} onClick={() => go(index + 1)}>
					<FaStepForward aria-hidden />
				</button>
			</div>
		</div>
	);
}
