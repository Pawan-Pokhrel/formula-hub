'use client';

import { ClipMap, Order } from '@/components/races/MovingRace';
import { useClip } from '@/components/races/useClip';
import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import FlagPanel from '@/components/ui/FlagPanel';
import PageShell from '@/components/ui/PageShell';
import TyreRing from '@/components/ui/TyreRing';
import LineChart from '@/components/ui/chart/LineChart';
import { onBlack, teamVars } from '@/lib/color';
import { getDriverName } from '@/lib/drivers';
import { percent } from '@/lib/marks';
import { glideTo } from '@/lib/motion/motion';
import { raceHref } from '@/lib/nav';
import { setQuery, useQuery } from '@/lib/query';
import { WALLS, WALL_IDS, answersOf, gapLines, judge } from '@/lib/race/yourCalls';
import { tyreWord } from '@/lib/race/words';
import { getTeamColor } from '@/lib/teams';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { FaArrowRight, FaPause, FaPlay, FaRedo } from 'react-icons/fa';

const COLORS = { HAM: ['Mercedes', 'Hamilton'], VER: ['Red Bull', 'Verstappen'] };
const colorOf = (code, year) => getTeamColor(COLORS[code]?.[0], year);
const surname = (code) => COLORS[code]?.[1] ?? getDriverName(code);

const BELOW_MENU = 100;
const still = { subscribe: () => () => {}, state: { second: 0, playing: false } };

/** The last minute before the decision, as it was. It stops where the question is asked. */
function LastMinute({ call, wall }) {
	const clip = useMemo(() => ({ ...wall.clip, year: call.year, round: call.round, name: wall.name }), [wall, call]);
	const { box, phase, race, clock, error, toggle, retry } = useClip(clip);
	const { second, playing } = useSyncExternalStore((clock ?? still).subscribe, () => (clock ?? still).state, () => still.state);
	const over = Boolean(clock) && second >= clip.to;
	const flag = race?.flagsAt(second).find((one) => one.type === 'SC');
	return (
		<div ref={box} className="relative grid overflow-hidden rounded-2xl border border-white/15 bg-black/45 lg:grid-cols-[minmax(0,1fr)_290px]">
			<div className="relative h-[290px] sm:h-[360px] lg:h-[400px]">
				{phase === 'ready' ?
					<ClipMap race={race} clock={clock} cars={clip.cars} />
				:	<div className="absolute inset-0 grid place-items-center">
						<Circuit race={clip.circuit} title={`Outline of the circuit of the ${wall.name}`} weight={1.4} className="h-[78%] w-[78%] text-white/45" />
						{phase === 'failed' && (
							<p role="alert" className="absolute bottom-5 flex flex-wrap items-center justify-center gap-3 px-4 text-[15px]">
								The replay didn’t load. {error.message}
								<Button size="sm" onClick={retry}>Try again</Button>
							</p>
						)}
					</div>
				}
				{flag && <FlagPanel flag="sc" className="absolute inset-x-0 top-3 mx-auto w-fit min-w-52" />}
				<Button size="sm" disabled={!clock} onClick={toggle} className="absolute right-3 bottom-3 bg-black/70! md:right-auto md:left-3">
					{playing ?
						<><FaPause aria-hidden className="text-xs" /> Pause</>
					: over ?
						<><FaRedo aria-hidden className="text-xs" /> The last minute again</>
					:	<><FaPlay aria-hidden className="text-xs" /> Play</>}
				</Button>
			</div>
			<div className="pit-board m-2.5 rounded-xl p-3.5">
				<p className="flex items-baseline justify-between px-1 pb-3">
					<span className="font-hero text-[34px] leading-none font-black text-[#ffe14d]">L{call.lap}</span>
					<span className="text-[15px] font-semibold text-white/85">of {call.total_laps}</span>
				</p>
				{race ? <Order race={race} second={second} cars={clip.cars} /> : <div className="h-[294px] max-lg:h-[140px]" />}
			</div>
		</div>
	);
}

/** The cars that matter, as they stand at the moment of the question. */
function Facts({ call }) {
	const rows = call.order.filter((one) => [call.driver, call.target].includes(one.car));
	return (
		<ul className="grid gap-2.5 sm:grid-cols-2">
			{rows.map((one) => (
				<li key={one.car} style={teamVars(colorOf(one.car, call.year))} className="standing flex items-center gap-4 rounded-2xl border border-white/20 px-4 py-3">
					<span className="font-hero text-[40px] leading-none font-black tabular-nums">{one.position}</span>
					<span className="min-w-0 flex-1">
						<span className="block font-hero text-xl leading-tight font-black uppercase">{surname(one.car)}</span>
						<span className="block text-sm text-white/90">{one.behind_leader_s ? `${one.behind_leader_s.toFixed(1)} s behind` : 'Leads'}</span>
					</span>
					<TyreRing compound={one.compound} age={one.tyre_age} size={30} />
				</li>
			))}
		</ul>
	);
}

const Tag = ({ children, look }) => <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${look}`}>{children}</span>;

/** Every answer with its chance, and who picked it. */
function Answers({ call, wall, mine }) {
	const rows = answersOf(call, mine);
	return (
		<ol className="space-y-3">
			{rows.map((row, i) => {
				const label = row.id === 'engineer' ? `Box on lap ${row.pit_lap}, ${tyreWord(row.compound)}` : wall.options[row.id][0];
				return (
					<li key={row.id} className={`relative overflow-hidden rounded-2xl border p-4 ${row.you ? 'border-white/60 bg-white/10' : 'border-white/12 bg-black/35'}`}>
						<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
							{row.compound ? <TyreRing compound={row.compound} size={26} /> : <span aria-hidden className="h-[26px] w-[26px] rounded-full border-2 border-dashed border-white/40" />}
							<span className="text-lg leading-tight font-bold">{label}</span>
							{row.you && <Tag look="bg-white text-black">You</Tag>}
							{row.team && <Tag look="bg-[rgb(var(--c))] text-black">{wall.wall}</Tag>}
							{row.engineer && <Tag look="bg-gold text-black">Engineer</Tag>}
							<span className="ml-auto font-hero text-[34px] leading-none font-black tracking-[-0.03em] tabular-nums">{percent(row.p_finish_ahead_of_target)}</span>
						</div>
						<div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
							<span className={`chart-bar block h-full rounded-full ${i === 0 ? 'bg-gold' : 'bg-white/65'}`} style={{ width: percent(row.p_finish_ahead_of_target) }} />
						</div>
					</li>
				);
			})}
		</ol>
	);
}

function Gap({ call, plan, label }) {
	const [me, other] = [surname(call.driver), surname(call.target)];
	const { series, ranges } = useMemo(() => {
		const lines = gapLines(call, plan);
		return {
			series: [
				{ id: 'real', label: 'Real', name: 'What happened', color: onBlack(colorOf(call.driver, call.year)), points: lines.real },
				{ id: 'plan', label: 'Yours', name: `${label}, the middle of the runs`, color: '#ffffff', dashed: true, points: lines.plan },
			],
			ranges: [{ id: 'spread', color: '#ffffff', points: lines.range }],
		};
	}, [call, plan, label]);
	return (
		<>
			<LineChart
				series={series}
				ranges={ranges}
				summary={`Seconds between ${me} and ${other}: what happened, and what your call would give. Above zero is ahead.`}
				height={330}
				levelY={0}
				markX={call.lap}
				markLabel="Your call"
				xTitle={(x) => `Lap ${x}`}
				yLabel={(y) => (Math.abs(y) < 0.05 ? 'Level' : `${y > 0 ? '+' : '−'}${Math.abs(Math.round(y * 10) / 10)}`)}
				labelWidth={56}
			/>
			<p className="mt-2 text-[13px] text-text-2">Above the white line {me} is ahead of {other}, in seconds. The grey area holds 80% of the simulated races with your call.</p>
		</>
	);
}

/** Your call, the engineer's and the team's, then what really happened. */
function Outcome({ call, wall, mine, onAgain }) {
	const heading = useRef(null);
	useEffect(() => {
		heading.current.focus({ preventScroll: true });
		return glideTo(document.scrollingElement, heading.current.getBoundingClientRect().top + scrollY - BELOW_MENU, 520, 'scrollTop');
	}, [mine]);
	const plan = call.options.find((one) => one.id === mine);
	const next = WALL_IDS[(WALL_IDS.indexOf(call.id) + 1) % WALL_IDS.length];
	const place = { 1: 'won', 2: 'finished second' }[call.real.finish] ?? `finished ${call.real.finish}th`;
	return (
		<div style={teamVars(colorOf(call.driver, call.year))} className="feed-in mt-10">
			<h2 ref={heading} tabIndex={-1} className="text-[28px] leading-[1.08] font-bold tracking-[-0.02em] text-balance outline-none md:text-[40px]">{judge(call, mine, wall.wall)}</h2>
			<div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
				<section className="panel p-5 sm:p-6">
					<h3 className="text-lg font-bold">Chance to finish ahead of {surname(call.target)}</h3>
					<p className="mt-1 mb-4 text-[15px] text-text-2">From {call.sims.toLocaleString('en-GB')} simulated endings for each answer, using only the laps driven by then.</p>
					<Answers call={call} wall={wall} mine={mine} />
				</section>
				<section className="panel p-5 sm:p-6">
					<h3 className="text-lg font-bold">What happened: {surname(call.driver)} {place}</h3>
					<p className="mt-2 max-w-prose text-[15px] leading-relaxed text-white/90">{wall.after}</p>
					<div className="mt-5">
						<Gap call={call} plan={plan} label={wall.options[mine][0]} />
					</div>
					<p className="mt-5 max-w-prose rounded-2xl bg-white/6 px-4 py-3 text-[15px] leading-relaxed">{wall.lesson}</p>
				</section>
			</div>
			<div className="mt-7 flex flex-wrap gap-3">
				<Button look="red" href={raceHref(call.year, call.round, 'replay', { t: wall.watch, drivers: `${call.driver},${call.target}` })}>
					<FaPlay aria-hidden className="text-xs" /> Watch what happened
				</Button>
				<Button href={raceHref(call.year, call.round, 'strategy', { lap: call.lap, drivers: call.driver })}>Try any other lap</Button>
				<Button onClick={onAgain}>Ask me again</Button>
				<Button look="quiet" href={`/your-call/${next}`}>
					Next: {WALLS[next].short} <FaArrowRight aria-hidden className="text-xs" />
				</Button>
			</div>
		</div>
	);
}

/** The race stops at a famous decision and hides what came next, until you have chosen. */
export default function YourCall({ call }) {
	const wall = WALLS[call.id];
	const asked = useQuery().get('call');
	const mine = call.options.some((one) => one.id === asked) ? asked : null;
	const question = useRef(null);
	const choose = (id) => setQuery({ call: id });
	return (
		<PageShell lamps={['0 210 190', '225 6 0']}>
			<div data-grows style={teamVars(colorOf(call.driver, call.year))} className="pit-call -mx-4 border-y border-white/15 px-4 py-7 sm:mx-0 sm:rounded-3xl sm:border sm:p-8 lg:p-10">
				<p className="text-sm font-semibold text-white/90">You make the call. {wall.short}, on the {wall.wall} pit wall</p>
				<h1 ref={question} tabIndex={-1} className="mt-3 text-[34px] leading-[1.02] font-bold tracking-[-0.03em] text-balance outline-none md:text-[52px] min-[1800px]:text-[60px]">{wall.title}</h1>
				<p className="mt-4 max-w-3xl text-base leading-relaxed text-pretty text-white/90 md:text-lg">{wall.scene}</p>
				<div className="mt-7 grid gap-5">
					<LastMinute call={call} wall={wall} />
					<Facts call={call} />
				</div>
				<div role="group" aria-label="Your call" data-reads-query className="mt-6 grid gap-3 md:grid-cols-3">
					{call.options.map(({ id, compound }) => {
						const [title, why] = wall.options[id];
						const on = id === mine;
						return (
							<button
								key={id}
								type="button"
								aria-pressed={on}
								onClick={() => choose(id)}
								className={`press flex min-h-24 items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-colors ${on ? 'border-white bg-red shadow-[0_18px_50px_-14px_rgb(225_6_0/0.95)]' : 'border-white/30 bg-black/55 hover:border-white hover:bg-black/75'}`}
							>
								{compound ? <TyreRing compound={compound} size={40} /> : <span aria-hidden className="h-10 w-10 shrink-0 rounded-full border-[3px] border-dashed border-white/50" />}
								<span>
									<span className="block text-xl leading-tight font-bold">{title}</span>
									<span className={`mt-1 block text-[15px] leading-snug ${on ? 'text-white' : 'text-white/80'}`}>{why}</span>
								</span>
							</button>
						);
					})}
				</div>
				{!mine && <p className="mt-4 text-[15px] text-white/80">What came next stays hidden until you choose.</p>}
			</div>
			{mine && (
				<Outcome
					call={call}
					wall={wall}
					mine={mine}
					onAgain={() => {
						choose(null);
						question.current.focus();
						question.current.scrollIntoView({ block: 'center' });
					}}
				/>
			)}
		</PageShell>
	);
}
