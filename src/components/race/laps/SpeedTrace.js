'use client';

import { tyreName } from '@/components/ui/TyreRing';
import { lapTime } from '@/lib/race/names';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { lineLooks } from './LapCharts';

const LEFT = 62;
const RIGHT = 18;
const ROWS = { speed: [18, 190], gap: [232, 58], throttle: [312, 44], brake: [376, 22], gear: [418, 44] };
const HEIGHT = 492;
const GEARS = 8;
const LETTERS = { S: 'SOFT', M: 'MEDIUM', H: 'HARD', I: 'INTERMEDIATE', W: 'WET' };

/** Speed, throttle, brake and gear of two best laps along the same metres of track. */
export default function SpeedTrace({ traces, people, sectors = [] }) {
	const box = useRef(null);
	const id = useId();
	const [width, setWidth] = useState(720);
	const [at, setAt] = useState(null);
	useLayoutEffect(() => {
		const watcher = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
		watcher.observe(box.current);
		return () => watcher.disconnect();
	}, []);

	const pair = people.filter((one) => traces[one.id]).slice(0, 2);
	const looks = lineLooks(pair);
	const laps = pair.map((one) => traces[one.id]);
	if (!pair.length) return <p className="text-[15px] text-text-2">The source has no speed data for these drivers. Try others from the result.</p>;

	const points = laps[0].speed.length;
	const top = Math.ceil(Math.max(...laps.flatMap((lap) => lap.speed)) / 50) * 50;
	const x = (i) => LEFT + (i / (points - 1)) * (width - LEFT - RIGHT);
	const line = (values, [from, height], low, high) =>
		values.map((value, i) => `${x(i).toFixed(1)},${(from + height - ((value - low) / (high - low)) * height).toFixed(1)}`).join(' ');
	// The second lap measured against the first, at the same share of the lap.
	const gap = laps[1] ? laps[1].clock.map((time, i) => time - laps[0].clock[i]) : null;
	const reach = gap ? Math.max(0.2, ...gap.map(Math.abs)) : 1;

	const read = (event) => {
		const place = event.clientX - box.current.getBoundingClientRect().left;
		setAt(Math.max(0, Math.min(points - 1, Math.round(((place - LEFT) / (width - LEFT - RIGHT)) * (points - 1)))));
	};
	const onKeyDown = (event) => {
		const step = { ArrowLeft: -4, ArrowRight: 4 }[event.key];
		if (event.key === 'Escape') setAt(null);
		if (!step) return;
		event.preventDefault();
		setAt((now) => Math.max(0, Math.min(points - 1, (now ?? 0) + step)));
	};
	const metres = at === null ? 0 : Math.round((laps[0].length * at) / (points - 1));
	const words = at === null ? '' : `${metres} metres: ${pair.map((one, i) => `${one.surname} ${laps[i].speed[at]} kilometres an hour, gear ${laps[i].gear[at]}, throttle ${laps[i].throttle[at]} per cent${laps[i].brake[at] === '1' ? ', braking' : ''}`).join('; ')}`;
	const label = (text, [from]) => (
		<text x={0} y={from + 11} className="fill-white/70 text-xs">{text}</text>
	);

	return (
		<div>
			<ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
				{pair.map((one, i) => (
					<li key={one.id} className="flex items-center gap-2">
						<svg aria-hidden width="26" height="6"><line x1="0" x2="26" y1="3" y2="3" stroke={looks[i].color} strokeWidth="3" strokeDasharray={looks[i].dashed ? '6 4' : undefined} /></svg>
						<span className="font-semibold">{one.surname}</span>
						<span className="text-text-2 tabular-nums">{lapTime(laps[i].time)}, lap {laps[i].lap}, {(tyreName(LETTERS[laps[i].tyre]) ?? '').toLowerCase()}</span>
					</li>
				))}
			</ul>
			<div
				ref={box}
				tabIndex={0}
				role="group"
				aria-label={`Speed, throttle, brake and gear around the lap for ${pair.map((one) => one.surname).join(' and ')}. Use the left and right arrow keys to read values.`}
				aria-describedby={`${id}-read`}
				onPointerMove={read}
				onPointerDown={read}
				onPointerLeave={(event) => event.pointerType === 'mouse' && setAt(null)}
				onBlur={() => setAt(null)}
				onKeyDown={onKeyDown}
				className="relative touch-pan-y rounded-xl"
				style={{ height: HEIGHT }}
			>
				<svg aria-hidden width={width} height={HEIGHT} className="absolute inset-0">
					{Array.from({ length: Math.floor(top / 100) + 1 }, (_, i) => i * 100).map((speed) => {
						const y = ROWS.speed[0] + ROWS.speed[1] * (1 - speed / top);
						return (
							<g key={speed}>
								<line x1={LEFT} x2={width - RIGHT} y1={y} y2={y} stroke="rgb(255 255 255 / 0.09)" />
								{speed > 0 && <text x={LEFT - 8} y={y + 4} textAnchor="end" className="fill-white/65 text-xs tabular-nums">{speed}</text>}
							</g>
						);
					})}
					{label('km/h', ROWS.speed)}
					{sectors.map((edge, i) => (
						<g key={edge}>
							<line x1={x(edge * (points - 1))} x2={x(edge * (points - 1))} y1={ROWS.speed[0]} y2={HEIGHT - 26} stroke="rgb(255 255 255 / 0.22)" strokeDasharray="3 5" />
							<text x={x(edge * (points - 1)) + 5} y={ROWS.speed[0] + ROWS.speed[1] - 5} className="fill-white/65 text-xs">Sector {i + 2}</text>
						</g>
					))}
					<g className="chart-draw">
						{gap && (
							<>
								<line x1={LEFT} x2={width - RIGHT} y1={ROWS.gap[0] + ROWS.gap[1] / 2} y2={ROWS.gap[0] + ROWS.gap[1] / 2} stroke="rgb(255 255 255 / 0.2)" />
								<polyline points={line(gap, ROWS.gap, reach, -reach)} fill="none" stroke="#fff" strokeWidth="1.75" />
							</>
						)}
						{laps.map((lap, i) => ({ lap, i })).reverse().map(({ lap, i }) => {
							const look = { fill: 'none', stroke: looks[i].color, strokeDasharray: looks[i].dashed ? '6 4' : undefined, strokeLinejoin: 'round' };
							const half = ROWS.brake[1] / 2;
							return (
								<g key={pair[i].id}>
									<polyline points={line(lap.speed, ROWS.speed, 0, top)} {...look} strokeWidth="2.25" />
									<polyline points={line(lap.throttle, ROWS.throttle, 0, 100)} {...look} strokeWidth="1.5" />
									<polyline points={line([...lap.gear].map(Number), ROWS.gear, 1, GEARS)} {...look} strokeWidth="1.5" />
									{[...lap.brake.matchAll(/1+/g)].map((run) => (
										<rect key={run.index} x={x(run.index)} width={Math.max(1.5, x(run.index + run[0].length) - x(run.index))} y={ROWS.brake[0] + (laps.length > 1 ? i * half : 0)} height={(laps.length > 1 ? half : ROWS.brake[1]) - 2} rx="2" fill={looks[i].color} />
									))}
								</g>
							);
						})}
					</g>
					{gap && label('Gap', ROWS.gap)}
					{label('Throttle', ROWS.throttle)}
					{label('Brake', ROWS.brake)}
					{label('Gear', ROWS.gear)}
					{[0, 0.25, 0.5, 0.75, 1].map((share) => (
						<text key={share} x={x(share * (points - 1))} y={HEIGHT - 6} textAnchor={share === 0 ? 'start' : share === 1 ? 'end' : 'middle'} className="fill-white/65 text-xs tabular-nums">
							{((laps[0].length * share) / 1000).toFixed(1)} km
						</text>
					))}
					{at !== null && <line x1={x(at)} x2={x(at)} y1={ROWS.speed[0]} y2={HEIGHT - 26} stroke="#fff" strokeOpacity="0.65" />}
				</svg>
				{at !== null && (
					<div aria-hidden className="pointer-events-none absolute top-6 z-10 rounded-xl border border-white/15 bg-[#121216]/95 px-3 py-2 text-[13px] shadow-[0_14px_40px_rgb(0_0_0/0.6)]" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
						<p className="font-semibold tabular-nums">{metres} m</p>
						{pair.map((one, i) => (
							<p key={one.id} className="mt-1 whitespace-nowrap tabular-nums">
								<span className="font-semibold" style={{ color: looks[i].color }}>{one.code}</span> {laps[i].speed[at]} km/h, gear {laps[i].gear[at]}
								{laps[i].brake[at] === '1' ? ', brakes' : `, ${laps[i].throttle[at]}%`}
							</p>
						))}
						{gap && (
							<p className="mt-1 text-text-2 tabular-nums">
								{Math.abs(gap[at]) < 0.005 ? 'Level' : `${gap[at] > 0 ? pair[0].surname : pair[1].surname} ahead by ${Math.abs(gap[at]).toFixed(2)} s`}
							</p>
						)}
					</div>
				)}
			</div>
			<p id={`${id}-read`} className="sr-only" aria-live="polite">{words}</p>
			{gap && <p className="mt-2 text-[13px] text-text-2">In the gap line, down means {pair[1].surname} is losing time to {pair[0].surname}. Both laps are laid over each other by distance, from each car’s own sensors.</p>}
		</div>
	);
}
