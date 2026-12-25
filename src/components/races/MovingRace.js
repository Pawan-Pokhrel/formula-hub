'use client';

import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import { teamVars } from '@/lib/color';
import { getDriverFace } from '@/lib/drivers';
import { useMotion } from '@/lib/motion/motion';
import { raceHref } from '@/lib/nav';
import { gapText } from '@/lib/race/names';
import { createPainter } from '@/lib/race/painter';
import { describe } from '@/lib/race/words';
import { CURRENT_SEASON } from '@/lib/teams';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { FaExpandAlt, FaPause, FaPlay, FaRedo } from 'react-icons/fa';
import { useClip } from './useClip';

const INSETS = { top: 34, right: 34, bottom: 34, left: 34 };
const PLACES = 6;
/** How long a line about what just happened stays, in seconds of the race. */
const NEWS_FOR = 24;

export function Map({ race, clock, cars }) {
	const { calm } = useMotion();
	const box = useRef(null);
	const back = useRef(null);
	const front = useRef(null);
	useEffect(() => {
		const faces = {};
		// Our photos are from 2026, and would put 2021's Hamilton in red.
		for (const code of race.year === CURRENT_SEASON ? cars : []) {
			const src = getDriverFace(code);
			if (src) faces[code] = Object.assign(new Image(), { src });
		}
		const painter = createPainter({ back: back.current, front: front.current, race, faces, font: getComputedStyle(document.body).fontFamily, onHits: () => {} });
		painter.set({ car: cars[0], battle: { drivers: cars }, follow: false, calm, insets: INSETS });
		const watcher = new ResizeObserver(([entry]) => painter.resize(Math.round(entry.contentRect.width), Math.round(entry.contentRect.height)));
		watcher.observe(box.current);
		const stop = clock.onPaint(painter.draw);
		painter.draw(clock.time);
		document.fonts?.ready.then(() => painter.refresh());
		return () => {
			watcher.disconnect();
			stop();
			painter.stop();
		};
	}, [race, clock, cars, calm]);
	return (
		<div ref={box} role="img" aria-label={`Map of the circuit with ${race.cars.length} cars moving as they did in the race`} className="absolute inset-0">
			<canvas ref={back} aria-hidden className="absolute inset-0 h-full w-full" />
			<canvas ref={front} aria-hidden className="absolute inset-0 h-full w-full" />
		</div>
	);
}

export function Order({ race, second, cars }) {
	const rows = race.board(second)?.slice(0, PLACES) ?? [];
	return (
		<ol aria-label="Order now" className="grid gap-1.5 max-lg:grid-cols-2">
			{rows.map((row) => {
				const driver = race.drivers[row.id];
				const chosen = cars.includes(row.id);
				return (
					<li key={row.id} style={teamVars(driver.color)} className={`flex h-11 items-center gap-2.5 overflow-hidden rounded-xl border px-3 ${chosen ? 'standing border-white/45' : 'border-white/10 bg-black/45'}`}>
						<span className="w-4 text-center font-hero text-base font-black tabular-nums">{row.position}</span>
						<span aria-hidden className="h-5 w-1 rounded-full bg-[rgb(var(--l))]" />
						<span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
							<span className="lg:hidden">{row.id}</span>
							<span className="max-lg:hidden">{driver.surname}</span>
						</span>
						<span className="text-[13px] text-white/85 tabular-nums">{row.position === 1 ? 'Leads' : gapText(row.gapLeader)}</span>
					</li>
				);
			})}
		</ol>
	);
}

const still = { subscribe: () => () => {}, state: { second: 0, playing: false } };

/** What changes while it plays: the lap, the order, the news and the button. */
function Playing({ clip, clip: { cars }, race, clock, toggle, children }) {
	const { second, playing } = useSyncExternalStore((clock ?? still).subscribe, () => (clock ?? still).state, () => still.state);
	const over = Boolean(clock) && second >= clip.to;
	const news = race?.events.findLast((event) => event.t <= second && second - event.t < NEWS_FOR && (event.m || (event.kind === 'pass' && event.pos <= 3)));
	const said = news && describe(news, race);
	return children({
		lap: race ? race.lapAt(second) : null,
		order: race && <Order race={race} second={second} cars={cars} />,
		news: said,
		button: (
			<Button look="glass" disabled={!clock} onClick={toggle} className="min-w-28 max-lg:px-4">
				{playing ?
					<><FaPause aria-hidden className="text-xs" /> Pause</>
				: over ?
					<><FaRedo aria-hidden className="text-xs" /> Again</>
				:	<><FaPlay aria-hidden className="text-xs" /> Play</>}
			</Button>
		),
		second,
	});
}

/** A real race, already moving. `clip` is one of CLIPS; the text is there before the race is. */
export default function MovingRace({ clip, as: Title = 'h2', className = '', children }) {
	const { box, phase, race, clock, error, toggle, retry } = useClip(clip);
	const color = race?.drivers[clip.cars[0]].color ?? '#E10600';
	return (
		<section ref={box} aria-label={`${clip.name} ${clip.year}`} style={teamVars(color)} className={`moving-race relative isolate overflow-hidden rounded-3xl border border-white/15 ${className}`}>
			<Playing clip={clip} race={race} clock={clock} toggle={toggle}>
				{({ lap, order, news, button, second }) => (
					<div className="grid lg:h-[600px] lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)_250px] min-[1800px]:lg:h-[660px]">
						<div className="relative z-10 flex flex-col items-start p-6 lg:p-9 lg:pr-0">
							<p className="text-sm font-semibold text-white/90">
								{clip.name} {clip.year}
							</p>
							<Title className="mt-3 text-[28px] leading-[1.08] font-bold tracking-[-0.02em] text-balance lg:text-[38px]">{clip.title}</Title>
							<p className="mt-3 max-w-sm text-base text-pretty text-white/85">{clip.line}</p>
							<div className="mt-6 flex flex-wrap gap-2.5">
								<Button look="red" className="max-lg:px-4" href={raceHref(clip.year, clip.round, 'replay', { t: second > clip.from && second < clip.to ? second : clip.from, drivers: clip.cars.join(',') })}>
									<FaExpandAlt aria-hidden className="text-xs" /> Play from here
								</Button>
								{button}
							</div>
							<div role="status" className="mt-auto min-h-16 pt-6 max-lg:hidden">
								{news && (
									<p key={news.title} className="feed-in rounded-xl border border-white/20 bg-black/55 px-4 py-2.5">
										<span className="block text-[17px] leading-tight font-bold">{news.title}</span>
										<span className="block text-sm text-white/85">{news.detail}</span>
									</p>
								)}
							</div>
						</div>
						<div className="relative h-[340px] lg:h-auto">
							{phase === 'ready' ?
								<Map race={race} clock={clock} cars={clip.cars} />
							:	<div className="absolute inset-0 grid place-items-center">
									<Circuit race={clip.circuit} title={`Outline of the circuit of the ${clip.name}`} weight={1.4} className="h-[78%] max-h-[440px] w-[78%] text-white/45" />
									{phase === 'failed' && (
										<p role="alert" className="absolute bottom-6 flex flex-wrap items-center justify-center gap-3 px-4 text-[15px]">
											This race didn’t load. {error.message}
											<Button size="sm" onClick={retry}>Try again</Button>
										</p>
									)}
								</div>
							}
							{news && (
								<p aria-hidden key={news.title} className="feed-in absolute inset-x-4 bottom-2 rounded-xl border border-white/20 bg-black/75 px-4 py-2 text-center text-[15px] font-bold lg:hidden">
									{news.title}
								</p>
							)}
						</div>
						<div className="relative z-10 flex flex-col p-5 pt-2 lg:p-7 lg:pl-0">
							<p className="mb-4 flex items-baseline gap-2 lg:justify-end">
								<span className="text-sm font-semibold text-white/85">Lap</span>
								<span className="font-hero text-[44px] leading-none font-black tabular-nums">{lap ?? '–'}</span>
								<span className="text-sm text-white/85 tabular-nums">{race ? `of ${race.totalLaps}` : ''}</span>
								<span className="text-sm text-white/85 max-lg:ml-auto">{clip.speed}× speed</span>
							</p>
							<div className="min-h-[156px] lg:min-h-[294px]">{order}</div>
						</div>
					</div>
				)}
			</Playing>
			{children}
		</section>
	);
}
