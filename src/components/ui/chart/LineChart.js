'use client';

import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { runs, spread, ticks } from './scale';

const TOP = 14;
const BOTTOM = 30;
const LABEL_ROOM = 17;
const NONE = [];

/**
 * Lines over laps, rounds or years. Straight between points, broken where a value is missing,
 * and named at their ends instead of in a legend.
 *
 * `series`: { id, label, color, dashed?, quiet?, points: [{ x, y, color? }] }, first one on top.
 * `ranges`: { id, color, points: [{ x, low, high }] }, a shaded area between two values, for what
 * is likely. `levelY` draws one height stronger, such as "level".
 * `bands`: { from, to, label, color } for flag periods. `markX` draws a line at one x.
 * `axis` fixes { left, right } so charts above each other share their laps. With `yDomain`,
 * whatever lies outside is cut off at the edge.
 * `flip` puts 1 at the top, for places. `summary` says in words what the chart shows.
 * Hover, touch or the arrow keys read out one x.
 */
export default function LineChart({
	series,
	summary,
	height = 300,
	xLabel = (x) => x,
	xTitle,
	yLabel = (y) => y,
	yDomain,
	flip = false,
	bands = [],
	ranges = NONE,
	levelY,
	markX,
	markLabel,
	axis,
	labelWidth = 92,
	className = '',
}) {
	const box = useRef(null);
	const id = useId();
	const [width, setWidth] = useState(720);
	const [at, setAt] = useState(null);

	useLayoutEffect(() => {
		const measure = () => setWidth(Math.max(260, box.current.clientWidth));
		measure();
		const watcher = new ResizeObserver(measure);
		watcher.observe(box.current);
		return () => watcher.disconnect();
	}, []);

	const { xs, low, high } = useMemo(() => {
		const areas = ranges.flatMap((range) => range.points);
		const all = [...series.flatMap((line) => line.points), ...areas];
		const values = [...all.map((point) => point.y), ...areas.flatMap((point) => [point.low, point.high])].filter((y) => y !== null && y !== undefined);
		return {
			xs: [...new Set(all.map((point) => point.x))].sort((a, b) => a - b),
			low: yDomain?.[0] ?? Math.min(...values),
			high: yDomain?.[1] ?? Math.max(...values),
		};
	}, [series, ranges, yDomain]);

	const steps = (flip ? [...new Set([low, ...ticks(low, high, 4)])] : ticks(low, high, 4)).filter((y) => Number.isInteger(y) || !flip);
	const left = axis?.left ?? 12 + Math.max(...steps.map((y) => String(yLabel(y)).length), 1) * 7.5;
	const right = axis?.right ?? (width < 480 ? Math.min(labelWidth, Math.max(60, 16 + 7.6 * Math.max(0, ...series.map((line) => line.label?.length ?? 0)))) : labelWidth);
	const x = (value) => (xs.length < 2 ? left : left + ((value - xs[0]) / (xs.at(-1) - xs[0])) * (width - left - right));
	const y = (value) => {
		const share = high === low ? 0.5 : (value - low) / (high - low);
		return TOP + (flip ? share : 1 - share) * (height - TOP - BOTTOM);
	};

	const lines = series.map((line) => ({ ...line, runs: runs(line.points), last: line.points.findLast((point) => point.y !== null && point.y !== undefined) }));
	const named = lines.filter((line) => line.last && line.label);
	const labelY = spread(named.map((line) => y(line.last.y)), LABEL_ROOM, TOP, height - BOTTOM);

	// Two flags in a row: the second name goes under the first instead of over it.
	const bandNames = [];
	for (const band of bands) {
		const from = x(band.from) + 4;
		let row = 0;
		while (bandNames.some((one) => one.row === row && one.to > from)) row += 1;
		bandNames.push({ row, to: from + band.label.length * 6.4 + 6 });
	}

	const every = Math.ceil(xs.length / Math.max(2, Math.floor((width - left - right) / 46)));
	const shownX = xs.filter((_, i) => i % every === 0);

	const read = (event) => {
		const place = event.clientX - box.current.getBoundingClientRect().left;
		setAt(xs.reduce((best, value) => (Math.abs(x(value) - place) < Math.abs(x(best) - place) ? value : best), xs[0]));
	};
	const onKeyDown = (event) => {
		const now = at === null ? xs.length : xs.indexOf(at);
		const to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: xs.length - 1, Escape: null }[event.key];
		if (to === undefined) return;
		event.preventDefault();
		setAt(to === null ? null : xs[Math.max(0, Math.min(xs.length - 1, to))]);
	};

	const readout =
		at !== null &&
		lines
			.map((line) => ({ line, value: line.points.find((point) => point.x === at)?.y }))
			.filter(({ value }) => value !== null && value !== undefined)
			.sort((a, b) => (flip ? a.value - b.value : b.value - a.value));

	if (!xs.length) return null;
	return (
		<figure className={className}>
			<div
				ref={box}
				tabIndex={0}
				role="group"
				aria-label={`${summary} Use the left and right arrow keys to read the values.`}
				aria-describedby={`${id}-read`}
				onPointerMove={read}
				onPointerDown={read}
				onPointerLeave={(event) => event.pointerType === 'mouse' && setAt(null)}
				onBlur={() => setAt(null)}
				onKeyDown={onKeyDown}
				className="relative touch-pan-y rounded-xl"
				style={{ height }}
			>
				<svg aria-hidden width={width} height={height} className="absolute inset-0 overflow-visible">
					{bands.map((band, i) => (
						<g key={`${band.from}-${band.label}`}>
							<rect x={x(band.from)} width={Math.max(2, x(band.to) - x(band.from))} y={TOP} height={height - TOP - BOTTOM} fill={band.color} opacity="0.16" />
							<text x={x(band.from) + 4} y={TOP + 11 + bandNames[i].row * 14} className="fill-white/75 text-[11px]">
								{band.label}
							</text>
						</g>
					))}
					{steps.map((value) => (
						<g key={value}>
							<line x1={left} x2={width - right} y1={y(value)} y2={y(value)} stroke="rgb(255 255 255 / 0.1)" />
							<text x={left - 8} y={y(value) + 4} textAnchor="end" className="fill-white/65 text-xs tabular-nums">
								{yLabel(value)}
							</text>
						</g>
					))}
					{shownX.map((value) => (
						<text key={value} x={x(value)} y={height - 9} textAnchor="middle" className="fill-white/65 text-xs tabular-nums">
							{xLabel(value)}
						</text>
					))}
					{levelY !== undefined && levelY >= low && levelY <= high && <line x1={left} x2={width - right} y1={y(levelY)} y2={y(levelY)} stroke="#fff" strokeOpacity="0.55" />}
					{markX !== undefined && markX !== null && (
						<g>
							<line x1={x(markX)} x2={x(markX)} y1={TOP} y2={height - BOTTOM} stroke="#fff" strokeOpacity="0.45" strokeDasharray="3 4" />
							{markLabel && <text x={x(markX) + 5} y={height - BOTTOM - 6} className="fill-white/75 text-[11px]">{markLabel}</text>}
						</g>
					)}
					{yDomain && (
						<clipPath id={`${id}-room`}>
							<rect x={left - 4} y={TOP - 4} width={Math.max(0, width - left - right + 8)} height={height - TOP - BOTTOM + 8} />
						</clipPath>
					)}
					<g clipPath={yDomain ? `url(#${id}-room)` : undefined}>
					{ranges.map((range) => (
						<polygon
							key={range.id}
							points={[...range.points.map((point) => `${x(point.x)},${y(point.high)}`), ...range.points.toReversed().map((point) => `${x(point.x)},${y(point.low)}`)].join(' ')}
							fill={range.color}
							opacity="0.2"
						/>
					))}
					<g className="chart-draw">
						{[...lines].reverse().map((line) => (
							<g key={line.id} fill="none" stroke={line.color} strokeWidth={line.quiet ? 1.25 : 2.5} opacity={line.quiet ? 0.45 : 1} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={line.dashed ? '7 6' : undefined}>
								{line.runs.map((run) =>
									run.length === 1 ? <circle key={run[0].x} cx={x(run[0].x)} cy={y(run[0].y)} r="3" fill={run[0].color ?? line.color} stroke="none" />
									: run.some((point) => point.color) ?
										run.slice(1).map((point, i) => (
											<line key={point.x} x1={x(run[i].x)} y1={y(run[i].y)} x2={x(point.x)} y2={y(point.y)} stroke={point.color ?? line.color} />
										))
									:	<polyline key={run[0].x} points={run.map((point) => `${x(point.x)},${y(point.y)}`).join(' ')} />
								)}
								{line.dots &&
									line.points.map(
										(point) =>
											point.y !== null &&
											point.y !== undefined && (
												<circle key={point.x} cx={x(point.x)} cy={y(point.y)} r={line.dots === 'large' ? 5 : 3} fill={point.color ?? line.color} stroke="#0b0b0d" strokeWidth="2" strokeDasharray="none" />
											)
									)}
							</g>
						))}
					</g>
					</g>
					{named.map((line, i) => (
						<text key={line.id} x={x(line.last.x) + 8} y={labelY[i] + 4} fill={line.color} opacity={line.quiet ? 0.7 : 1} className="text-[13px] font-semibold">
							{line.label}
						</text>
					))}
					{at !== null && (
						<>
							<line x1={x(at)} x2={x(at)} y1={TOP} y2={height - BOTTOM} stroke="#fff" strokeOpacity="0.6" />
							{readout.map(({ line, value }) => (
								<circle key={line.id} cx={x(at)} cy={y(value)} r="4.5" fill={line.color} stroke="#0b0b0d" strokeWidth="2" />
							))}
						</>
					)}
				</svg>
				{readout && (
					<div
						className="pointer-events-none absolute top-2 z-10 max-w-60 rounded-xl border border-white/15 bg-[#121216]/95 px-3 py-2 text-[13px] shadow-[0_14px_40px_rgb(0_0_0/0.6)]"
						style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}
					>
						<p className="font-semibold">
							{xTitle ? xTitle(at) : xLabel(at)}
						</p>
						<ul className="mt-1 space-y-0.5">
							{readout.slice(0, 8).map(({ line, value }) => (
								<li key={line.id} className="flex items-center gap-2">
									<span aria-hidden className="h-2 w-2 rounded-full" style={{ background: line.color }} />
									<span className="flex-1 truncate text-white/80">{line.name ?? line.label}</span>
									<span className="font-semibold tabular-nums">{yLabel(value)}</span>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
			<p id={`${id}-read`} className="sr-only" aria-live="polite">
				{readout && `${xTitle ? xTitle(at) : xLabel(at)}: ${readout.map(({ line, value }) => `${line.name ?? line.label} ${yLabel(value)}`).join(', ')}`}
			</p>
			<details className="mt-2 text-sm text-text-2">
				<summary className="inline-flex min-h-9 items-center rounded-lg px-2 hover:text-white">Show as a table</summary>
				<div tabIndex={0} role="region" aria-label="The chart as a table" className="relative mt-2 max-h-80 overflow-auto rounded-xl border border-white/10">
					<table className="w-full text-left text-[13px] tabular-nums">
						<thead className="sticky top-0 bg-[#121216]">
							<tr>
								<th className="px-3 py-2" />
								{lines.map((line) => (
									<th key={line.id} scope="col" className="px-3 py-2 font-semibold whitespace-nowrap text-white">
										{line.name ?? line.label}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{xs.map((value) => (
								<tr key={value} className="border-t border-white/8">
									<th scope="row" className="px-3 py-1.5 font-medium whitespace-nowrap text-white/85">
										{xTitle ? xTitle(value) : xLabel(value)}
									</th>
									{lines.map((line) => {
										const found = line.points.find((point) => point.x === value)?.y;
										return (
											<td key={line.id} className="px-3 py-1.5">
												{found === null || found === undefined ? '–' : yLabel(found)}
											</td>
										);
									})}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</details>
		</figure>
	);
}
