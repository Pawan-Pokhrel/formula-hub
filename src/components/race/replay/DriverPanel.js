'use client';

import Link from '@/components/common/IntentLink';
import Photo from '@/components/ui/Photo';
import TeamSurface from '@/components/ui/TeamSurface';
import TyreRing, { tyreColor, tyreName } from '@/components/ui/TyreRing';
import { CURRENT_DRIVERS } from '@/lib/drivers';
import { raceHref } from '@/lib/nav';
import { gapText, lapTime, ordinal } from '@/lib/race/names';
import { useRace } from '../RaceProvider';

const LAPS_SHOWN = 6;

/** Laps on one set of tyres, up to now: [{ compound, from, to }]. */
export function stintsOf(race, car, lap) {
	const stints = [];
	for (const row of race.lapsOf(car).slice(0, lap)) {
		const last = stints.at(-1);
		if (last && last.stint === row.stint && last.compound === row.compound) last.to = row.lap;
		else stints.push({ stint: row.stint, compound: row.compound, from: row.lap, to: row.lap });
	}
	return stints;
}

function Fact({ label, children }) {
	return (
		<div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
			<dt className="text-[13px] text-text-2">{label}</dt>
			<dd className="mt-0.5 text-lg leading-tight font-bold tabular-nums">{children}</dd>
		</div>
	);
}

/** One car's race so far: place, gaps, tyres, stops and last laps. */
export default function DriverPanel({ second }) {
	const { race, year, round, car, choose } = useRace();
	const board = race.board(second);
	if (!car || !board) {
		return (
			<div className="px-4 py-6">
				<p className="text-[15px] font-semibold">Follow a driver</p>
				<p className="mt-1 text-[15px] text-text-2">Choose a car in the order or on the map to see its tyres, stops and lap times.</p>
				<ul className="mt-4 grid grid-cols-4 gap-2">
					{(board ?? []).slice(0, 8).map((row) => (
						<li key={row.id}>
							<button type="button" onClick={() => choose(row.id)} title={`Follow ${race.drivers[row.id].name}`} className="grid w-full place-items-center gap-1 rounded-xl p-1.5 hover:bg-white/10">
								<Photo code={race.year === 2026 ? row.id : null} number={race.drivers[row.id].number} color={race.drivers[row.id].color} size={48} />
								<span className="text-[13px] font-semibold">{row.id}</span>
								<span className="sr-only">, follow {race.drivers[row.id].name}</span>
							</button>
						</li>
					))}
				</ul>
			</div>
		);
	}
	const driver = race.drivers[car];
	const row = board.find((one) => one.id === car);
	const lap = race.lapOf(row, second);
	const done = race.lapsOf(car).filter((one) => one.end !== null && one.end <= second);
	const tyre = race.tyreOn(car, lap);
	const best = done.filter((one) => one.time && !one.estimated).reduce((least, one) => (!least || one.time < least.time ? one : least), null);
	const overall = race.fastest(second);
	const stints = stintsOf(race, car, lap);
	const stops = race.stops.filter((stop) => stop.car === car && stop.from <= second);
	const profile = CURRENT_DRIVERS.find((one) => one.code === car && one.fullName === driver.name);
	const [first] = driver.name.split(' ');

	return (
		<div className="h-full overflow-y-auto p-3">
			<TeamSurface color={driver.color} kind="plate" ghost={driver.number} ghostClass="top-3 right-2 text-[130px]" bodyClass="flex min-h-36 items-end justify-between gap-3 p-4">
				<div className="min-w-0">
					<p className="font-script text-[26px] leading-none [text-shadow:0_2px_10px_rgb(0_0_0/0.4)]">{first}</p>
					<p className="mt-1 truncate font-hero text-[26px] leading-none font-black uppercase">{driver.surname}</p>
					<p className="mt-2 inline-flex rounded-full border border-white/25 bg-black/35 px-3 py-0.5 text-[13px] font-semibold">{driver.team}</p>
				</div>
				<p className="font-hero text-[44px] leading-none font-black italic">{row.active ? `P${row.position}` : 'Out'}</p>
			</TeamSurface>
			<dl className="mt-3 grid grid-cols-2 gap-2">
				<Fact label="To the car ahead">{row.position === 1 ? 'Leads' : row.active ? gapText(row.gapAhead, 1) || '–' : '–'}</Fact>
				<Fact label="To the leader">{row.position === 1 ? 'Leads' : row.active ? gapText(row.gapLeader, 1) || '–' : '–'}</Fact>
				<Fact label="Started">{driver.grid ? ordinal(driver.grid) : 'Pit lane'}</Fact>
				<Fact label="Tyres">{tyre ? <TyreRing compound={tyre.compound} age={tyre.age} size={24} /> : '–'}</Fact>
			</dl>

			<h2 className="mt-5 text-[15px] font-bold">Stints</h2>
			<div className="mt-2 flex h-7 gap-1" role="img" aria-label={stints.map((one) => `${tyreName(one.compound)}, laps ${one.from} to ${one.to}`).join('; ') || 'No laps yet'}>
				{stints.map((one) => (
					<span key={one.from} className="grid place-items-center rounded-md text-xs font-bold text-black" style={{ flexGrow: one.to - one.from + 1, background: tyreColor(one.compound) }}>
						{one.to - one.from > 3 && one.to - one.from + 1}
					</span>
				))}
				<span style={{ flexGrow: Math.max(0, race.totalLaps - lap) }} className="rounded-md bg-white/7" />
			</div>
			{stops.length > 0 && (
				<ul className="mt-2 text-[13px] text-text-2">
					{stops.map((stop) => (
						<li key={stop.from} className="flex justify-between py-0.5">
							<span>Stop on lap {stop.lap}</span>
							<span className="tabular-nums">{row.active && second < stop.to ? 'In the pit lane now' : stop.seconds ? `${stop.seconds.toFixed(1)} s in the pit lane` : ''}</span>
						</li>
					))}
				</ul>
			)}

			<h2 className="mt-5 text-[15px] font-bold">Last laps</h2>
			{done.length === 0 ?
				<p className="mt-1 text-[15px] text-text-2">{race.resultOnly ? 'No lap times for this race.' : 'No lap finished yet.'}</p>
			:	<table className="mt-1 w-full text-sm tabular-nums">
					<tbody>
						{done.slice(-LAPS_SHOWN).reverse().map((one) => {
							const isBest = overall?.car === car && overall.lap === one.lap;
							const isOwn = !isBest && best?.lap === one.lap;
							return (
								<tr key={one.lap} className="border-t border-white/8">
									<th scope="row" className="py-1.5 text-left font-medium text-text-2">Lap {one.lap}</th>
									<td className="text-text-2">{one.inLap ? 'In lap' : one.outLap ? 'Out lap' : ''}</td>
									<td className={`text-right font-semibold ${isBest ? 'text-best' : isOwn ? 'text-personal' : ''} ${one.estimated ? 'italic' : ''}`} title={one.estimated ? 'Estimated: the source has no time for this lap' : undefined}>
										{lapTime(one.time)} {isBest ? 'FL' : isOwn ? 'PB' : ''}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			}
			<div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
				<Link href={raceHref(year, round, 'laps')} scroll={false} className="inline-flex min-h-11 items-center text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">All laps</Link>
				<Link href={raceHref(year, round, 'strategy')} scroll={false} className="inline-flex min-h-11 items-center text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">Strategy</Link>
				{profile && <Link href={`/drivers/${profile.slug}`} className="inline-flex min-h-11 items-center text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white">Driver page</Link>}
			</div>
		</div>
	);
}
