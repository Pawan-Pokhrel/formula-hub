'use client';

import LineChart from '@/components/ui/chart/LineChart';
import TyreRing, { tyreColor } from '@/components/ui/TyreRing';
import { gapSoFar, percent, pitWindow, TYRE_WORDS } from '@/lib/race/calls';
import { onBlack } from '@/lib/color';
import { ordinal } from '@/lib/race/names';
import { useMemo } from 'react';

const PLACES_SHOWN = 8;
const LAPS_BEFORE = 12;
const PLANS_SHOWN = 6;

/** Where the simulated races end: one bar for each place. */
export function Finishes({ plan, color }) {
	const all = Object.entries(plan.position_distribution).map(([place, share]) => ({ place: Number(place), share }));
	const top = Math.max(...all.map((one) => one.share));
	const rows = all.length > PLACES_SHOWN ? all.toSorted((a, b) => b.share - a.share).slice(0, PLACES_SHOWN).sort((a, b) => a.place - b.place) : all;
	return (
		<ul className="space-y-2">
			{rows.map(({ place, share }) => (
				<li key={place} className="grid grid-cols-[3.2rem_minmax(0,1fr)_4.6rem] items-center gap-3">
					<span className="font-hero text-lg font-black italic">P{place}</span>
					<span className={`rounded-md bg-white/6 ${rows.length < 4 ? 'h-14' : 'h-7'}`}>
						<span className="chart-bar block h-full min-w-1 rounded-md" style={{ width: `${(share / top) * 100}%`, background: color, opacity: share === top ? 1 : 0.55 }} />
					</span>
					<span className="text-right text-[15px] font-semibold whitespace-nowrap tabular-nums">{percent(share)}<span className="sr-only"> to finish {ordinal(place)}</span></span>
				</li>
			))}
		</ul>
	);
}

/** Seconds to the rival: what happened so far, then what the plan would do, with its spread. */
export function GapChart({ race, answer, plan, second }) {
	const { driver, target, decision_lap: lap, total_laps: totalLaps } = answer;
	const me = race.drivers[driver];
	const other = race.drivers[target];
	const { series, ranges } = useMemo(() => {
		const past = gapSoFar(race, driver, target, second, Math.max(1, lap - LAPS_BEFORE));
		const at = (values, i) => (values[i] === undefined ? null : -values[i]);
		const laps = Array.from({ length: totalLaps - lap }, (_, i) => lap + 1 + i);
		const now = -answer.model.gap_to_target_s;
		const start = [{ x: lap, y: now, low: now, high: now }];
		return {
			series: [
				{ id: 'plan', label: 'Plan', name: 'This plan, middle of the runs', color: '#ffffff', dashed: true, points: [...start, ...laps.map((x, i) => ({ x, y: at(plan.gap.mid, i) }))] },
				{ id: 'real', label: past.at(-1)?.x > lap + 2 ? 'Real' : '', name: 'What happened', color: onBlack(me.color), points: past },
			],
			ranges: [{ id: 'spread', color: '#ffffff', points: [...start, ...laps.map((x, i) => ({ x, low: at(plan.gap.high, i), high: at(plan.gap.low, i) }))] }],
		};
	}, [race, driver, target, second, lap, totalLaps, plan, me.color, answer]);
	const window = plan === answer.best ? pitWindow(answer) : null;
	return (
		<>
			<LineChart
				series={series}
				ranges={ranges}
				summary={`Seconds between ${me.surname} and ${other.surname}, lap by lap. Above zero is ahead.`}
				height={280}
				levelY={0}
				markX={lap}
				markLabel="The call"
				xTitle={(x) => `Lap ${x}`}
				yLabel={(y) => (Math.abs(y) < 0.05 ? 'Level' : `${y > 0 ? '+' : '−'}${Math.abs(Math.round(y * 10) / 10)}`)}
				bands={window ? [{ from: window.from, to: Math.max(window.to, window.from + 0.6), label: 'Pit window', color: tyreColor(window.compound) }] : []}
				labelWidth={52}
			/>
			<p className="mt-2 text-[13px] text-text-2">
				Above the white line {me.surname} is ahead of {other.surname}. The grey area holds 80% of the simulated races.
				{window && ` Stopping for ${TYRE_WORDS[window.compound]} ${window.from === window.to ? `on lap ${window.from}` : `anywhere from lap ${window.from} to ${window.to}`} is about equally good.`}
			</p>
		</>
	);
}

/** Every plan the engineer tried that is worth a look. One press shows it in the charts. */
export function Plans({ answer, chosen, onChoose, name }) {
	const { plans, best, target, decision_lap: lap } = answer;
	const stay = plans.find((plan) => !plan.pit_lap);
	const top = plans.slice(0, PLANS_SHOWN);
	const shown = stay && !top.includes(stay) ? [...top.slice(0, -1), stay] : top;
	return (
		<div className="overflow-x-auto">
			<table className="w-full text-left text-[15px]">
				<thead className="text-[13px] text-text-2">
					<tr>
						<th scope="col" className="pb-2 font-medium">Plan</th>
						{target && <th scope="col" className="pb-2 pl-3 text-right font-medium">Ahead of {name(target)}</th>}
						<th scope="col" className="pb-2 pl-3 text-right font-medium">Average place</th>
						{target && <th scope="col" className="pb-2 pl-3 text-right font-medium max-sm:hidden">Catches up</th>}
					</tr>
				</thead>
				<tbody>
					{shown.map((plan) => {
						const on = plan.plan === chosen.plan;
						return (
							<tr key={plan.plan} className={`border-t border-white/8 ${on ? 'bg-white/8' : ''}`}>
								<th scope="row" className="font-semibold">
									<button type="button" aria-pressed={on} onClick={() => onChoose(plan.plan)} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left hover:bg-white/8">
										{plan.compound ? <TyreRing compound={plan.compound} size={22} /> : <span aria-hidden className="grid h-[22px] w-[22px] place-items-center rounded-full border-2 border-white/40 text-xs">–</span>}
										<span className="whitespace-nowrap">{plan.pit_lap ? `Box ${plan.pit_lap === lap + 1 ? 'this lap' : `lap ${plan.pit_lap}`}` : 'Stay out'}</span>
										{plan.plan === best.plan && <span className="rounded-md bg-emerald-600 px-1.5 text-xs leading-5 font-bold">Best</span>}
									</button>
								</th>
								{target && (
									<td className="pl-3 text-right font-bold tabular-nums">{percent(plan.p_finish_ahead_of_target)}</td>
								)}
								<td className="pl-3 text-right tabular-nums">{plan.expected_position.toFixed(1)}</td>
								{target && <td className="pl-3 text-right text-text-2 tabular-nums max-sm:hidden">{plan.median_catch_lap > lap + 1 ? `Lap ${plan.median_catch_lap}` : '–'}</td>}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
