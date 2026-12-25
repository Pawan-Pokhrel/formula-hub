'use client';

import { useMemo } from 'react';

export default function MomentumSparkline({ driver, teamColor }) {
	const history = driver.standings_history;

	const { path, points, areaPath, latestGap } = useMemo(() => {
		if (!history || history.length < 2) return {};

		const width = 100;
		const height = 36;
		const padding = 2;

		const pointsValues = history.map((h) => h.points);
		const min = Math.min(...pointsValues);
		const max = Math.max(...pointsValues);
		const range = max - min || 1;

		const coords = history.map((h, i) => {
			const x = (i / (history.length - 1)) * (width - padding * 2) + padding;
			const y =
				height - padding - ((h.points - min) / range) * (height - padding * 2);
			return { x, y, points: h.points, round: h.round };
		});

		const linePath = coords
			.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
			.join(' ');

		const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;

		const gap =
			history[history.length - 1].points - history[history.length - 2].points;

		return { path: linePath, points: coords, areaPath, latestGap: gap };
	}, [history]);

	if (!history || history.length < 2) {
		return (
			<div className="flex h-24 items-center justify-center rounded-md border border-white/10 bg-black/34">
				<p className="text-[11px] font-semibold text-zinc-500">
					Not enough rounds yet
				</p>
			</div>
		);
	}

	return (
		<div className="rounded-md border border-white/10 bg-black/34 p-2.5">
			<svg
				viewBox="0 0 100 36"
				preserveAspectRatio="none"
				className="h-24 w-full"
			>
				<defs>
					<linearGradient
						id={`spark-fill-${driver.driver_code}`}
						x1="0"
						y1="0"
						x2="0"
						y2="1"
					>
						<stop
							offset="0%"
							stopColor={teamColor}
							stopOpacity="0.35"
						/>
						<stop
							offset="100%"
							stopColor={teamColor}
							stopOpacity="0"
						/>
					</linearGradient>
				</defs>
				<path
					d={areaPath}
					fill={`url(#spark-fill-${driver.driver_code})`}
				/>
				<path
					d={path}
					fill="none"
					stroke={teamColor}
					strokeWidth="1.5"
					vectorEffect="non-scaling-stroke"
					strokeLinejoin="round"
					strokeLinecap="round"
				/>
				{points.map((p, i) => (
					<circle
						key={p.round}
						cx={p.x}
						cy={p.y}
						r={i === points.length - 1 ? 1.8 : 1}
						fill={
							i === points.length - 1 ? teamColor : 'rgba(255,255,255,0.25)'
						}
					/>
				))}
			</svg>
			<div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-zinc-500">
				<span>R{history[0].round}</span>
				<span className={latestGap >= 0 ? 'text-emerald-400' : 'text-red-400'}>
					{latestGap >= 0 ? '+' : ''}
					{latestGap} last round
				</span>
				<span>R{history[history.length - 1].round}</span>
			</div>
		</div>
	);
}
