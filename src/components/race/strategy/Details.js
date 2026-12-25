'use client';

import LineChart from '@/components/ui/chart/LineChart';
import Tabs from '@/components/ui/Tabs';
import TyreRing, { tyreColor, tyreName } from '@/components/ui/TyreRing';
import { onBlack } from '@/lib/color';
import { lapTime } from '@/lib/race/names';
import { lapRange } from '@/lib/race/session';
import { flagWords } from '@/lib/race/words';
import { useMemo, useState } from 'react';

const TABS = [
	{ value: 'places', label: 'Places' },
	{ value: 'stops', label: 'Pit stops' },
	{ value: 'wear', label: 'Tyre wear' },
	{ value: 'track', label: 'Conditions' },
];
const WEAR_LAPS = 14;

function Places({ race, second, cars }) {
	const series = useMemo(
		() =>
			race.cars
				.toSorted((a, b) => cars.includes(b) - cars.includes(a))
				.map((id) => ({
					id,
					label: cars.length === 0 || cars.includes(id) ? id : '',
					name: race.drivers[id].surname,
					color: onBlack(race.drivers[id].color),
					quiet: !cars.includes(id),
					dashed: cars.includes(id) && cars.some((other) => other !== id && cars.indexOf(other) < cars.indexOf(id) && race.drivers[other].color === race.drivers[id].color),
					points: [{ x: 0, y: race.grid.indexOf(id) + 1 }, ...race.lapsOf(id).filter((lap) => lap.end !== null && lap.end <= second).map((lap) => ({ x: lap.lap, y: lap.position }))],
				})),
		[race, second, cars]
	);
	if (race.lapsOf(race.grid[0])[0]?.end > second) return <p className="text-[15px] text-text-2">The first lap isn’t over yet.</p>;
	return (
		<LineChart
			series={series}
			summary="Place of every car at the end of each lap."
			height={340}
			flip
			yDomain={[1, race.cars.length]}
			xTitle={(lap) => (lap === 0 ? 'Grid' : `Lap ${lap}`)}
			labelWidth={44}
		/>
	);
}

function Stops({ race, second, car, onChoose }) {
	const done = race.stops.filter((stop) => stop.from <= second).toReversed();
	if (!done.length) return <p className="text-[15px] text-text-2">Nobody has stopped yet.</p>;
	const place = (id, lap) => race.lapsOf(id)[lap - 1]?.position;
	return (
		<div tabIndex={0} role="region" aria-label="Pit stops so far" className="relative max-h-[340px] overflow-auto">
			<table className="w-full text-left text-[15px]">
				<thead className="sticky top-0 bg-[#111114] text-[13px] text-text-2">
					<tr>
						<th scope="col" className="py-2 font-medium">Lap</th>
						<th scope="col" className="py-2 pl-3 font-medium">Driver</th>
						<th scope="col" className="py-2 pl-3 font-medium">Tyres</th>
						<th scope="col" className="py-2 pl-3 text-right font-medium">Pit lane</th>
						<th scope="col" className="py-2 pl-3 text-right font-medium max-sm:hidden">Place</th>
					</tr>
				</thead>
				<tbody>
					{done.map((stop) => {
						const driver = race.drivers[stop.car];
						const before = race.tyreOn(stop.car, stop.lap);
						// How long it takes and on which tyres he leaves is known when he does.
						const over = second >= stop.to;
						const after = over && race.lapsOf(stop.car)[stop.lap]?.compound;
						const together = done.some((one) => one !== stop && one.lap === stop.lap && race.drivers[one.car].teamId === driver.teamId);
						const [from, to] = [place(stop.car, stop.lap - 1), place(stop.car, stop.lap + 1)];
						return (
							<tr key={`${stop.car}-${stop.from}`} className={`border-t border-white/8 ${stop.car === car ? 'bg-white/8' : ''}`}>
								<td className="py-2 tabular-nums">{stop.lap}</td>
								<th scope="row" className="py-1 pl-3 font-semibold">
									<button type="button" onClick={() => onChoose(stop.car)} className="flex min-h-9 items-center gap-2 rounded-lg px-1.5 hover:bg-white/10">
										<span aria-hidden className="h-4 w-1 rounded-full" style={{ background: driver.color }} />
										{driver.surname}
										{together && <span className="rounded-md border border-amber-300/50 px-1.5 text-xs font-semibold text-amber-200" title="Both cars of this team stopped on the same lap">Double</span>}
									</button>
								</th>
								<td className="py-2 pl-3">
									<span className="flex items-center gap-1.5">
										{before && <TyreRing compound={before.compound} size={20} />}
										<span aria-hidden>→</span>
										{after && <TyreRing compound={after} size={20} />}
									</span>
								</td>
								<td className="py-2 pl-3 text-right tabular-nums">{over && stop.seconds ? `${stop.seconds.toFixed(1)} s` : '–'}</td>
								<td className="py-2 pl-3 text-right text-text-2 tabular-nums max-sm:hidden">{from && to && race.lapsOf(stop.car)[stop.lap]?.end <= second ? `P${from} → P${to}` : '–'}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

const middle = (values) => {
	const sorted = values.toSorted((a, b) => a - b);
	return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};

function Wear({ race, second, car, answer }) {
	const model = answer?.model;
	const driver = race.drivers[car];
	const { series, domain } = useMemo(() => {
		if (!car) return { series: [] };
		const own = race.lapsOf(car).filter((lap) => lap.end !== null && lap.end <= second && lap.time).slice(-WEAR_LAPS);
		const field = own.map((lap) => ({ x: lap.lap, y: middle(race.cars.map((id) => race.lapsOf(id)[lap.lap - 1]?.time).filter(Boolean)) }));
		return {
			series: [
				{ id: 'own', label: car, name: driver.surname, color: onBlack(driver.color), points: own.map((lap) => ({ x: lap.lap, y: lap.time })) },
				{ id: 'field', label: 'Field', name: 'Middle of the field', color: '#c9c9cf', dashed: true, quiet: true, points: field },
			],
			domain: lapRange([...own, ...field.map((point) => ({ time: point.y }))]),
		};
	}, [race, second, car, driver]);
	return (
		<div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
			<div>
				<p className="mb-2 text-[15px] font-semibold">The last {WEAR_LAPS} laps</p>
				{series[0]?.points.length > 1 ?
					<LineChart series={series} summary={`Lap times of ${driver.surname} beside the middle of the field.`} height={260} yDomain={domain} yLabel={(y) => lapTime(y, 1)} xTitle={(lap) => `Lap ${lap}`} labelWidth={48} />
				:	<p className="text-[15px] text-text-2">Lap times appear here after two laps.</p>}
			</div>
			<div>
				<p className="mb-3 text-[15px] font-semibold">What a lap of age costs</p>
				{model ?
					<>
						<ul className="space-y-3">
							{Object.entries(model.deg_s_per_lap).map(([compound, cost]) => {
								const laps = model.laps_per_compound[compound];
								return (
									<li key={compound}>
										<p className="flex justify-between text-[15px]">
											<span className="flex items-center gap-2"><TyreRing compound={compound} size={20} /> {tyreName(compound)}</span>
											<span className="font-semibold tabular-nums">{cost.toFixed(3)} s</span>
										</p>
										<span className="mt-1.5 block h-2 rounded-full bg-white/7">
											<span className="chart-bar block h-full rounded-full" style={{ width: `${Math.min(100, (cost / 0.12) * 100)}%`, background: tyreColor(compound), opacity: laps ? 1 : 0.45 }} />
										</span>
										<p className="mt-1 text-[13px] text-text-2">{laps ? `From ${laps} laps of this race` : 'Nobody has used it yet, so this is a usual value'}</p>
									</li>
								);
							})}
						</ul>
						<p className="mt-4 text-[13px] text-text-2">A lighter car gains {model.fuel_gain_s_per_lap.toFixed(3)} s with every lap of fuel burned.</p>
					</>
				:	<p className="text-[15px] text-text-2">Ask the engineer to see how fast each tyre is wearing.</p>}
			</div>
		</div>
	);
}

function Track({ race, second, answer }) {
	const now = race.weatherAt(second);
	const [flag] = race.flagsAt(second);
	const cars = race.flags.filter((one) => ['SC', 'VSC', 'Red'].includes(one.type) && one.from <= second);
	const count = (type) => cars.filter((one) => one.type === type).length;
	const model = answer?.model;
	const facts = [
		['Flag', flag ? flagWords(flag.type) : 'Green'],
		['Track', now && now.track !== null ? `${Math.round(now.track)} °C` : null],
		['Air', now && now.air !== null ? `${Math.round(now.air)} °C` : null],
		['Rain', now ? (now.rain ? 'Yes' : 'No') : null],
		['Wind', now && now.wind !== null ? `${now.wind.toFixed(1)} m/s` : null],
		['Humidity', now && now.humidity !== null ? `${Math.round(now.humidity)}%` : null],
		['Safety cars so far', `${count('SC')}${count('VSC') ? ` and ${count('VSC')} virtual` : ''}`],
		['Red flags so far', String(count('Red'))],
		['A stop costs', model ? `${Math.round(model.pit_loss_s)} s` : null],
		['A stop costs now', model?.pit_loss_now_s ? `${Math.round(model.pit_loss_now_s)} s` : null],
	];
	return (
		<dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
			{facts.filter(([, value]) => value).map(([label, value]) => (
				<div key={label} className="panel-inset px-4 py-3">
					<dt className="text-[13px] text-text-2">{label}</dt>
					<dd className="mt-1 text-xl leading-tight font-bold tabular-nums">{value}</dd>
				</div>
			))}
		</dl>
	);
}

/** Places, pit stops, tyre wear and conditions: what the call stands on. */
export default function Details(props) {
	const [tab, setTab] = useState('places');
	const Body = { places: Places, stops: Stops, wear: Wear, track: Track }[tab];
	return (
		<>
			<Tabs label="Details" size="sm" items={TABS} value={tab} onChange={setTab} panel="strategy-details" />
			<div id="strategy-details" role="tabpanel" className="mt-4">
				<Body {...props} />
			</div>
		</>
	);
}
