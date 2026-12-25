'use client';

import Image from 'next/image';
import { FaRedo, FaTimes } from 'react-icons/fa';
import { ordinal, surname } from '@/lib/track/battles';

// Second, first, third: the shape of a podium.
const STEPS = [
	{ place: 1, height: 'h-16 sm:h-20' },
	{ place: 0, height: 'h-20 sm:h-28' },
	{ place: 2, height: 'h-14 sm:h-16' },
];
const MAX_NOTES = 3;

function PodiumStep({ car, place, height, info }) {
	if (!car) return <div className="flex-1" />;
	const color = info?.color || '#888888';
	return (
		<div className="flex min-w-0 flex-1 flex-col items-center">
			<div
				className="relative h-14 w-14 overflow-hidden rounded-full border-2 bg-black/60 sm:h-16 sm:w-16"
				style={{ borderColor: color, boxShadow: `0 0 22px ${color}66` }}
			>
				<Image
					src={`/images/drivers/${car.abbr}.png`}
					alt=""
					fill
					sizes="64px"
					className="object-cover object-top"
					onError={(e) => {
						e.currentTarget.style.display = 'none';
					}}
				/>
			</div>
			<div className="mt-2 w-full truncate text-center text-[11px] font-black tracking-wide text-white sm:text-[13px]">
				{surname(info?.full_name, car.abbr)}
			</div>
			<div
				className={`mt-1.5 flex w-full flex-col items-center justify-center rounded-t-md border-t-2 ${height}`}
				style={{
					borderColor: color,
					background: `linear-gradient(to bottom, ${color}80, ${color}1a)`,
				}}
			>
				<span className="text-2xl font-black leading-none text-white">{place + 1}</span>
				<span className="mt-1 text-[10px] font-bold tabular-nums text-white">
					{place === 0 ? 'WINNER' : car.gap}
				</span>
			</div>
		</div>
	);
}

/** Podium, fastest lap and what changed after the flag, once every car is home. */
export default function RaceFinishCard({ event, result, drivers, fastestLap, onReplay, onClose }) {
	const notes = [
		...result.disqualified.map((car) => `${car.abbr} ${ordinal(car.atLine).toLowerCase()}, then disqualified`),
		...result.dropped.map(
			(car) =>
				`${car.abbr} ${ordinal(car.atLine).toLowerCase()} at the line, ${ordinal(car.official).toLowerCase()} in the result`
		),
	];
	return (
		<section
			aria-label="Race result"
			className="animate-finish-in relative w-full max-w-[420px] overflow-hidden rounded-xl border border-white/15 bg-black/90 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
			onMouseDown={(e) => e.stopPropagation()}
		>
			<button
				type="button"
				onClick={onClose}
				aria-label="Close the result"
				className="absolute right-1 top-1 z-10 flex h-9 w-9 items-center justify-center rounded text-gray-400 transition-colors hover:text-white"
			>
				<FaTimes className="text-xs" />
			</button>
			<h2 className="pr-8 text-[13px] font-black uppercase tracking-[0.14em] text-white">{event}</h2>
			<p className="mt-0.5 text-[11px] text-gray-400">Official result</p>

			<div className="mt-4 flex items-end gap-2">
				{STEPS.map(({ place, height }) => (
					<PodiumStep
						key={place}
						place={place}
						height={height}
						car={result.podium[place]}
						info={drivers[result.podium[place]?.abbr]}
					/>
				))}
			</div>

			{fastestLap && (
				<div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-gray-300">
					<span className="h-2 w-2 shrink-0 rounded-full bg-purple-500" />
					Fastest lap
					<span className="ml-auto flex gap-2 font-bold tabular-nums text-white">
						<span>{fastestLap.abbr}</span>
						<span>{fastestLap.time}</span>
						<span className="text-gray-400">lap {fastestLap.lap}</span>
					</span>
				</div>
			)}
			{notes.length > 0 && (
				<div className="mt-3 text-[11px] leading-relaxed text-gray-300">
					<span className="font-bold text-white">Changed after the flag: </span>
					{notes.slice(0, MAX_NOTES).join('; ')}
					{notes.length > MAX_NOTES ? `; and ${notes.length - MAX_NOTES} more` : ''}.
				</div>
			)}
			<button
				type="button"
				onClick={onReplay}
				className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-red-600 text-[12px] font-black uppercase tracking-wider text-white transition-colors hover:bg-red-500"
			>
				<FaRedo className="text-[10px]" />
				Watch the last lap again
			</button>
		</section>
	);
}
