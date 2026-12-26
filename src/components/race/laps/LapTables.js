'use client';

import Tabs from '@/components/ui/Tabs';
import TyreRing from '@/components/ui/TyreRing';
import { lapTime } from '@/lib/race/names';
import { rate } from '@/lib/race/session';
import { useState } from 'react';
import { FaPlay } from 'react-icons/fa';

const LOOK = { best: 'text-best', own: 'text-personal', '': '' };
const MARK = { best: ['B', 'Best of all'], own: ['P', 'Personal best'] };

/** A time in its colour, with the letter that says the same without colour. */
function Timed({ value, kind, digits = 3, italic = false }) {
	const mark = MARK[kind];
	return (
		<span className={`whitespace-nowrap tabular-nums ${LOOK[kind]} ${kind ? 'font-bold' : ''} ${italic ? 'italic' : ''}`}>
			{value === null || value === undefined ? '–' : digits === 3 && value >= 60 ? lapTime(value) : value.toFixed(3)}
			{mark && (
				<span title={mark[1]} className="ml-1 inline-block w-3 text-[11px]">
					<span aria-hidden>{mark[0]}</span>
					<span className="sr-only">, {mark[1]}</span>
				</span>
			)}
		</span>
	);
}

/** Who is quickest in each third of the lap, and the lap each driver could have driven. */
export function BestSectors({ session, people }) {
	const holder = (s) => session.people.find((one) => session.own.get(one.id)?.sectors[s] === session.best.sectors[s]);
	const known = session.best.sectors.every((value) => value !== null);
	if (!known) return <p className="text-[15px] text-text-2">The source has no sector times for this session.</p>;
	const slowest = [0, 1, 2].map((s) => Math.max(...people.map((one) => session.own.get(one.id)?.sectors[s] ?? 0)));
	return (
		// `relative` keeps the hidden words for screen readers inside; outside they widen a phone's page.
		<div className="relative overflow-x-auto">
			<table className="w-full min-w-[30rem] text-sm">
				<thead>
					<tr className="text-left text-[13px] text-text-2">
						<th scope="col" className="pb-2 font-medium">Best of each</th>
						{[1, 2, 3].map((n) => <th key={n} scope="col" className="pb-2 pl-3 font-medium">Sector {n}</th>)}
						<th scope="col" className="pb-2 pl-3 text-right font-medium" title="The three best sectors added up">Ideal lap</th>
						<th scope="col" className="pb-2 pl-3 text-right font-medium">Best lap</th>
					</tr>
				</thead>
				<tbody>
					{people.map((one) => {
						const own = session.own.get(one.id);
						if (!own) return null;
						const ideal = own.sectors.every((value) => value !== null) ? own.sectors.reduce((sum, value) => sum + value, 0) : null;
						return (
							<tr key={one.id} className="border-t border-white/10">
								<th scope="row" className="py-3 pr-2 text-left font-semibold">
									<span className="flex items-center gap-2"><span aria-hidden className="h-5 w-1 rounded-full" style={{ background: one.color }} />{one.surname}</span>
								</th>
								{own.sectors.map((value, s) => {
									const kind = rate(value, session.best.sectors[s], value);
									return (
										<td key={s} className="py-3 pl-3">
											<Timed value={value} kind={kind} />
											<span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-white/8">
												<span className={`chart-bar block h-full rounded-full ${kind === 'best' ? 'bg-best' : 'bg-personal'}`} style={{ width: `${value ? Math.max(12, 100 - ((value - session.best.sectors[s]) / Math.max(0.25, slowest[s] - session.best.sectors[s])) * 60) : 0}%`, animationDelay: `${s * 120}ms` }} />
											</span>
										</td>
									);
								})}
								<td className="py-3 pl-3 text-right tabular-nums">{lapTime(ideal)}</td>
								<td className="py-3 pl-3 text-right"><Timed value={own.lap} kind={rate(own.lap, session.best.lap, own.lap)} /></td>
							</tr>
						);
					})}
				</tbody>
			</table>
			<p className="mt-3 text-[13px] text-text-2">
				Quickest of everyone:{' '}
				{[0, 1, 2].map((s) => `sector ${s + 1} ${holder(s)?.surname ?? '–'} ${session.best.sectors[s].toFixed(3)}`).join(', ')}.
			</p>
		</div>
	);
}

/** Every lap of one driver. `onWatch` opens a lap in the replay. */
export function LapTable({ session, people, onWatch }) {
	const [picked, setPicked] = useState(null);
	const person = people.find((one) => one.id === picked) ?? people[0];
	const rows = session.laps.get(person?.id) ?? [];
	const own = session.own.get(person?.id);
	const guessed = rows.some((row) => row.estimated);
	return (
		<div>
			{people.length > 1 && <Tabs as="choice" size="sm" label="Driver" items={people.map((one) => ({ value: one.id, label: one.surname }))} value={person.id} onChange={setPicked} className="mb-4" />}
			<div tabIndex={0} role="region" aria-label={`Laps of ${person.name}`} className="relative max-h-[30rem] overflow-auto rounded-xl border border-white/10">
				<table className="w-full text-sm">
					<thead className="sticky top-0 z-10 bg-[#141418] text-left text-[13px] text-text-2">
						<tr>
							<th scope="col" className="py-2.5 pl-3 font-medium">Lap</th>
							<th scope="col" className="py-2.5 pl-2 font-medium">Time</th>
							{[1, 2, 3].map((n) => <th key={n} scope="col" className="py-2.5 pl-1.5 font-medium max-sm:hidden">S{n}</th>)}
							<th scope="col" className="py-2.5 pl-2 font-medium">Tyre</th>
							<th scope="col" className="py-2.5 pr-3 pl-2 font-medium"><span className="sr-only">Notes</span></th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<LapRow key={row.lap} row={row} own={own} best={session.best} onWatch={onWatch && (() => onWatch(row, person.id))} />
						))}
					</tbody>
				</table>
			</div>
			<p className="mt-2 text-[13px] text-text-2">
				<span className="font-bold text-best">B</span> best of all, <span className="font-bold text-personal">P</span> personal best.{guessed && ' Laps in italics are our estimate: the source has no time for them.'}
			</p>
		</div>
	);
}

/** On a phone a press opens the sectors under the lap. */
function LapRow({ row, own, best, onWatch }) {
	const [open, setOpen] = useState(false);
	const sectors = row.sectors.map((value, s) => <Timed key={s} value={value} kind={rate(value, best.sectors[s], own.sectors[s])} />);
	return (
		<>
			<tr className="border-t border-white/8">
				<th scope="row" className="pl-3 text-left font-semibold tabular-nums">
					<button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Lap ${row.lap}, show sectors`} className="flex h-11 min-w-9 items-center sm:hidden">{row.lap}</button>
					<span className="max-sm:hidden">{row.lap}</span>
				</th>
				<td className="py-1.5 pl-2"><Timed value={row.time} kind={row.estimated ? '' : rate(row.time, best.lap, own.lap)} italic={row.estimated} /></td>
				{sectors.map((cell, s) => <td key={s} className="py-1.5 pl-1.5 text-[13px] max-sm:hidden">{cell}</td>)}
				<td className="py-1.5 pl-2"><TyreRing compound={row.compound} age={row.age} size={20} /></td>
				<td className="py-1 pr-1 pl-1 text-right whitespace-nowrap text-text-2">
					<span className="text-[13px]" title={row.inLap ? 'Ended in the pits' : row.outLap ? 'Started in the pits' : undefined}>{row.inLap ? 'In' : row.outLap ? 'Out' : ''}</span>
					{onWatch && (
						<button type="button" onClick={onWatch} aria-label={`Watch lap ${row.lap}`} title="Watch this lap" className="ml-1 inline-grid h-9 w-8 place-items-center rounded-full text-[11px] text-white/70 hover:bg-white/12 hover:text-white">
							<FaPlay aria-hidden />
						</button>
					)}
				</td>
			</tr>
			{open && (
				<tr className="sm:hidden">
					<td colSpan={4} className="px-3 pb-3">
						<span className="flex justify-between rounded-lg bg-white/6 px-3 py-2">{sectors.map((cell, s) => <span key={s}><span className="mr-1.5 text-[13px] text-text-2">S{s + 1}</span>{cell}</span>)}</span>
					</td>
				</tr>
			)}
		</>
	);
}
