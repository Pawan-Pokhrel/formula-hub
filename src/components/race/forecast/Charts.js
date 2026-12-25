'use client';

import LineChart from '@/components/ui/chart/LineChart';
import TyreRing, { tyreColor } from '@/components/ui/TyreRing';
import { onBlack } from '@/lib/color';
import { gapText, lapTime } from '@/lib/race/names';
import { flagBands, lapRange } from '@/lib/race/session';
import { useMemo } from 'react';

/** The laps he drove and the laps the model expected, with its usual miss as a band. */
export function DriverChart({ race, car, score, next, spread, second }) {
	const driver = race.drivers[car];
	const { series, ranges, domain } = useMemo(() => {
		const guesses = [...score.list.map((one) => ({ x: one.lap, y: one.guess })), ...(next.guess ? [{ x: next.lap, y: next.guess }] : [])];
		const real = race.lapsOf(car).filter((lap) => lap.end !== null && lap.end <= second).map((lap) => ({ x: lap.lap, y: lap.time }));
		return {
			series: [
				{ id: 'real', label: driver.code, name: `${driver.surname} drove`, color: onBlack(driver.color), points: real },
				{ id: 'model', label: 'Model', name: 'The model said', color: '#ffffff', dashed: true, points: guesses },
			],
			ranges: spread ? [{ id: 'band', color: '#ffffff', points: guesses.map((point) => ({ x: point.x, low: point.y - spread, high: point.y + spread })) }] : [],
			domain: lapRange(race.lapsOf(car).filter((lap) => lap.end !== null && lap.end <= second)),
		};
	}, [race, car, driver, score, next, spread, second]);
	if (series[0].points.length < 2) return <p className="text-[15px] text-text-2">The first laps have to be driven.</p>;
	const bands = flagBands(race).filter((band) => band.from <= race.lapAt(second)).map((band) => ({ ...band, to: Math.min(band.to, Math.max(band.from + 0.5, series[0].points.length)) }));
	return (
		<>
			<LineChart series={series} ranges={ranges} bands={bands} summary={`Lap times of ${driver.surname} beside the model's forecasts.`} height={330} yDomain={domain ?? undefined} yLabel={(y) => lapTime(y, 1)} xTitle={(lap) => `Lap ${lap}`} labelWidth={58} />
			<p className="mt-2 text-[13px] text-text-2">The grey band is where nine in ten normal laps fall. Pit laps and slow laps run off the edge: no lap-time model can see them coming.</p>
		</>
	);
}

/** What went into this forecast: five laps, the tyre, the car ahead, the point in the race. */
export function Inputs({ race, car, next, row }) {
	const { recent = [], last } = next;
	if (!recent.length) return <p className="text-[15px] text-text-2">Nothing yet.</p>;
	const times = recent.map((lap) => lap.time).filter(Boolean);
	const [low, high] = [Math.min(...times), Math.max(...times)];
	const tyre = race.tyreOn(car, next.lap);
	const before = race.lapsOf(car)[last.lap - 2]?.position;
	const moved = before && last.position ? before - last.position : 0;
	const facts = [
		['Tyres', tyre ? <TyreRing key="t" compound={tyre.compound} age={tyre.age} size={24} /> : '–'],
		['Car ahead', row?.position === 1 ? 'Leads' : row ? `${gapText(row.gapAhead) || '–'} s` : '–'],
		['Point in the race', `${Math.round((next.lap / race.totalLaps) * 100)}%`],
		['Places last lap', moved === 0 ? 'No change' : `${moved > 0 ? 'Up' : 'Down'} ${Math.abs(moved)}`],
	];
	return (
		<>
			<p className="text-[15px] font-semibold">Last laps</p>
			<ol className="mt-3 flex h-32 items-end gap-2">
				{recent.map((lap) => (
					<li key={lap.lap} className="flex h-full flex-1 flex-col justify-end gap-1.5 text-center">
						<span className="text-[13px] font-semibold tabular-nums">{lapTime(lap.time, 1)}</span>
						<span aria-hidden className="rounded-md" style={{ height: `${18 + ((lap.time - low) / Math.max(0.4, high - low)) * 46}%`, background: tyreColor(lap.compound), opacity: lap === last ? 1 : 0.55 }} />
						<span className="text-xs text-text-2"><span className="sr-only">Lap </span>{lap.lap}</span>
					</li>
				))}
			</ol>
			<dl className="mt-5 grid grid-cols-2 gap-2.5">
				{facts.map(([label, value]) => (
					<div key={label} className="panel-inset px-3.5 py-2.5">
						<dt className="text-[13px] text-text-2">{label}</dt>
						<dd className="mt-0.5 text-lg leading-tight font-bold tabular-nums">{value}</dd>
					</div>
				))}
			</dl>
			<p className="mt-3 text-[13px] text-text-2">It is not told the circuit, the weather or the driver’s place.</p>
		</>
	);
}

/** The average miss in every race of the season, each scored by a model that never saw it. */
export function RaceErrors({ card, year, round }) {
	const races = card.laps.by_race.filter((one) => one.year === year);
	const shown = races.length ? races : card.laps.by_race;
	const here = shown.findIndex((one) => one.year === year && one.round === round);
	const won = shown.filter((one) => one.mae < one.last_lap).length;
	const top = Math.max(...shown.map((one) => Math.max(one.mae, one.last_lap)));
	const mine = shown[here];
	return (
		<>
			<p className="text-[17px] leading-snug font-semibold">
				{mine ? `Here it misses a normal lap by ${mine.mae.toFixed(2)} s on average. Repeating the last lap misses by ${mine.last_lap.toFixed(2)} s.` : `It has not been scored on ${year}. These are the races it was scored on.`}
			</p>
			<ol className="mt-4 flex h-36 items-end gap-1" aria-label="Average miss by race">
				{shown.map((one, i) => (
					<li key={`${one.year}-${one.round}`} title={`${one.event} ${one.year}: model ${one.mae.toFixed(2)} s, last lap ${one.last_lap.toFixed(2)} s`} className="relative flex h-full flex-1 items-end">
						<span aria-hidden className="absolute inset-x-0 bottom-0 rounded-t-[4px] border border-b-0 border-white/35" style={{ height: `${(one.last_lap / top) * 100}%` }} />
						<span aria-hidden className={`w-full rounded-t-[4px] ${i === here ? 'bg-red' : 'bg-white/45'}`} style={{ height: `${(one.mae / top) * 100}%` }} />
						<span className="sr-only">{one.event}: {one.mae.toFixed(2)} seconds, last lap {one.last_lap.toFixed(2)}</span>
					</li>
				))}
			</ol>
			<p className="mt-3 text-[13px] text-text-2">
				Filled is the model, the outline is “same as last lap”. {here >= 0 && 'This race is red. '}The model was closer in {won} of {shown.length} races{races.length ? ` of ${year}` : ''}, each predicted without having learned from it.
			</p>
		</>
	);
}
