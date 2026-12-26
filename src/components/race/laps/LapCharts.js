'use client';

import Tabs from '@/components/ui/Tabs';
import { tyreColor, tyreName, tyreLetter } from '@/components/ui/TyreRing';
import { tyreSets } from '@/lib/race/tyreSets';
import LineChart from '@/components/ui/chart/LineChart';
import { onBlack } from '@/lib/color';
import { lapTime } from '@/lib/race/names';
import { lapRange } from '@/lib/race/session';
import { useState } from 'react';

const LARGEST_GAP = 600;
const AXIS = { left: 62, right: 62 };
const KINDS = {
	time: { label: 'Lap times', summary: 'Lap times by lap' },
	place: { label: 'Places', summary: 'Place at the end of each lap' },
	gap: { label: 'Gap to first', summary: 'Seconds behind the leader at the end of each lap' },
};

/** Teammates share a colour, so the second one is dashed. */
export function lineLooks(people) {
	const used = new Set();
	return people.map((one) => {
		const dashed = used.has(one.color);
		used.add(one.color);
		return { color: onBlack(one.color), dashed };
	});
}

/** Lap times, places or gaps of up to four drivers, with their tyres on the same laps below. */
export default function LapCharts({ session, people, bands, totalLaps }) {
	const [kind, setKind] = useState('time');
	const looks = lineLooks(people);
	const isRace = session.kind === 'race';
	const first = new Map();
	for (const rows of session.laps.values()) {
		for (const row of rows) if (row.end && row.end < (first.get(row.lap) ?? Infinity)) first.set(row.lap, row.end);
	}
	const slowest = isRace ? Infinity : (lapRange(people.flatMap((one) => session.laps.get(one.id) ?? []), false)?.[1] ?? Infinity);
	const value = {
		// Laps far off the pace would draw one long spike after another, so a session shows its fast laps.
		time: (row) => (isRace || row.time <= slowest ? row.time : null),
		place: (row) => row.position ?? null,
		// Standing in the pit lane at a red flag is no gap.
		gap: (row) => (row.end && row.end - first.get(row.lap) < LARGEST_GAP ? row.end - first.get(row.lap) : null),
	}[kind];
	const series = people.map((one, i) => ({
		id: one.id,
		label: one.code ?? one.surname.slice(0, 3).toUpperCase(),
		name: one.surname,
		...looks[i],
		dots: isRace ? undefined : 'large',
		points: (session.laps.get(one.id) ?? []).map((row) => ({ x: row.lap, y: value(row) ?? null })),
	}));
	const rows = people.flatMap((one) => session.laps.get(one.id) ?? []);
	const most = totalLaps ?? Math.max(1, ...rows.map((row) => row.lap));
	return (
		<div>
			{isRace && (
				<Tabs as="choice" size="sm" label="What the chart shows" items={Object.entries(KINDS).map(([id, { label }]) => ({ value: id, label }))} value={kind} onChange={setKind} className="mb-4" />
			)}
			<LineChart
				key={kind}
				series={series}
				summary={`${KINDS[kind].summary} for ${people.map((one) => one.surname).join(', ')}.`}
				height={320}
				xTitle={(lap) => `Lap ${lap}`}
				yLabel={kind === 'time' ? (y) => lapTime(y, 1) : kind === 'gap' ? (y) => `${Math.round(y * 10) / 10}` : undefined}
				yDomain={kind === 'time' ? (lapRange(rows, isRace) ?? undefined) : kind === 'place' ? [1, session.people.length] : undefined}
				flip={kind !== 'time'}
				bands={bands}
				axis={AXIS}
			/>
			<div className="mt-3 space-y-1.5" style={{ paddingLeft: AXIS.left, paddingRight: AXIS.right }}>
				{people.map((one) => (
					<Tyres key={one.id} person={one} rows={session.laps.get(one.id) ?? []} most={most} />
				))}
			</div>
			{people.some((one) => tyreSets(session.laps.get(one.id) ?? []).some((set) => !set.compound)) && <p className="mt-3 text-[13px] text-text-2">? means that the source doesn’t name the tyres.</p>}
			{kind === 'time' && <p className="mt-3 text-[13px] text-text-2">{isRace ? 'Pit laps and slow laps run off the top, so the racing laps stay readable.' : 'Only the fast laps are drawn.'} The table has every time.</p>}
		</div>
	);
}

/** The tyres of one driver, one block for each set, along the laps. */
function Tyres({ person, rows, most }) {
	const sets = tyreSets(rows);
	return (
		<div className="relative h-6" role="img" aria-label={`${person.surname}: ${sets.map((set) => `${tyreName(set.compound)}, laps ${set.from} to ${set.to}`).join('; ')}`}>
			<span aria-hidden className="absolute top-1/2 right-full mr-2 -translate-y-1/2 text-[13px] font-semibold">{person.code}</span>
			{sets.map((set) => (
				<span
					key={set.from}
					aria-hidden
					className="absolute inset-y-0 flex items-center justify-center overflow-hidden whitespace-nowrap rounded-[5px] text-xs font-bold text-black"
					style={{ left: `${((set.from - 1) / most) * 100}%`, width: `calc(${((set.to - set.from + 1) / most) * 100}% - 2px)`, background: tyreColor(set.compound) }}
				>
					{(set.to - set.from + 1) / most > 0.11 && `${tyreLetter(set.compound)} ${set.to - set.from + 1}`}
				</span>
			))}
		</div>
	);
}
