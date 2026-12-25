'use client';

import { getConstructorComparison, getDriverComparison } from '@/lib/api/standingsApi';
import { useEffect, useState } from 'react';

const MISSING = '–';

/** The season's figures, worked out by the server from the stored race results. */
function loadStats(kind, name, year) {
	return kind === 'driver' ?
			getDriverComparison(year, { left: name }).then((data) => data.drivers[0])
		:	getConstructorComparison(year, { left: name }).then((data) => data.constructors[0]);
}

function toCards(stats, kind) {
	// No stored race yet: the zeros the server sends then are not results.
	const fromRaces = (value) => (stats.races_entered && value != null ? value : MISSING);
	const average = fromRaces(stats.avg_finish);
	return [
		['Position', stats.position ? `P${stats.position}` : MISSING, kind === 'driver' ? 'Championship rank' : 'Constructor rank'],
		['Points', stats.points ?? MISSING, 'Championship total'],
		['Wins', stats.wins ?? MISSING, 'Grand Prix wins'],
		['Podiums', fromRaces(stats.podiums), 'Top-3 finishes'],
		['Poles', fromRaces(stats.poles), 'Starts from first'],
		['Top 10', fromRaces(stats.top10_finishes), kind === 'driver' ? 'Races in the top ten' : 'Both cars counted'],
		['Avg Finish', average === MISSING ? MISSING : `P${average.toFixed(2)}`, 'Average race result'],
		['DNFs', fromRaces(stats.dnf_count), 'Retirements'],
	];
}

/**
 * Eight figures for one driver or team in one season.
 * @param {{ kind: 'driver' | 'team', name: string, color: string, year: number }} props
 * `name` is a driver's code or a team's name.
 */
export default function SeasonStats({ kind, name, color, year }) {
	const [answer, setAnswer] = useState(null);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let active = true;
		loadStats(kind, name, year)
			.then((stats) => active && setAnswer({ stats }))
			.catch((error) => active && setAnswer({ error }));
		return () => {
			active = false;
		};
	}, [kind, name, year, attempt]);

	if (!answer) {
		return (
			<div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 animate-pulse">
				{Array.from({ length: 8 }, (_, index) => (
					<div
						key={index}
						className="relative flex flex-col p-4 rounded-2xl bg-white/3 border border-white/6 overflow-hidden"
					>
						<div className="h-2 w-16 rounded bg-white/10 mb-3" />
						<div className="h-8 w-12 rounded bg-white/20 mb-2" />
						<div className="h-2 w-20 rounded bg-white/5" />
					</div>
				))}
			</div>
		);
	}

	if (!answer.stats) {
		const failed = answer.error && answer.error.response?.status !== 404;
		return (
			<div
				role="status"
				className="flex flex-wrap items-center gap-3 p-4 mt-4 rounded-2xl bg-white/2 border border-white/5 text-sm text-white/70"
			>
				{failed ?
					<>
						This season&apos;s stats could not be loaded.
						<button
							type="button"
							onClick={() => {
								setAnswer(null);
								setAttempt((count) => count + 1);
							}}
							className="rounded-full border border-white/25 px-3 py-1 font-semibold text-white hover:bg-white/10"
						>
							Try again
						</button>
					</>
				:	<>This season&apos;s stats are not available yet.</>}
			</div>
		);
	}

	return (
		<div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
			{toCards(answer.stats, kind).map(([label, value, note]) => (
				<div
					key={label}
					className="flex flex-col p-4 rounded-xl bg-white/1.5 border border-white/4"
				>
					<div className="flex items-center gap-2 mb-1">
						<div
							className="w-1 h-1 rounded-full opacity-60"
							style={{ backgroundColor: color }}
						/>
						<p className="text-[10px] uppercase tracking-[0.18em] text-white/40 leading-none mt-px">
							{label}
						</p>
					</div>
					<p className="text-2xl md:text-3xl font-medium tracking-tight text-white mt-1">
						{value}
					</p>
					<p className="mt-1.5 text-[9px] text-white/30 uppercase tracking-widest">
						{note}
					</p>
				</div>
			))}
		</div>
	);
}
