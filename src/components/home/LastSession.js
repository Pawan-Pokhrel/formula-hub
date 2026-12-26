'use client';

import { Face } from '@/components/races/RaceRow';
import Tabs from '@/components/ui/Tabs';
import { teamVars } from '@/lib/color';
import { useState } from 'react';

function Rows({ rows, year, value }) {
	return (
		<ol className="grid flex-1 gap-x-5 gap-y-1.5 sm:grid-flow-col" style={{ gridTemplateRows: `repeat(${Math.ceil(rows.length / 2)}, minmax(48px, 1fr))` }}>
			{rows.map((driver) => (
				<li key={driver.name} style={teamVars(driver.color)} className="standing flex min-h-12 items-center gap-3 rounded-xl border border-white/12 px-2.5 py-1">
					<span className={`w-6 text-center font-hero text-lg font-black ${driver.position === 1 ? 'text-gold' : ''}`}>{driver.position ?? '–'}</span>
					<Face year={year} driver={driver} size={36} />
					<span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{driver.name}</span>
					<span className="text-[13px] text-white/85 tabular-nums">{value(driver)}</span>
				</li>
			))}
		</ol>
	);
}

/** In a race week: the session that ended last, and the grid once it is known. */
export default function LastSession({ next }) {
	const { last, grid, year } = next;
	const [show, setShow] = useState('last');
	const items = [{ value: 'last', label: last.name }, ...(grid.length ? [{ value: 'grid', label: 'Starting grid' }] : [])];
	return (
		<div className="panel flex flex-col p-5 md:p-6">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<h2 className="text-xl font-bold">{show === 'grid' ? 'Starting grid' : `${last.name}, the first ten`}</h2>
				{items.length > 1 && <Tabs as="choice" size="sm" label="Show" items={items} value={show} onChange={setShow} />}
			</div>
			{show === 'grid' ?
				<Rows rows={grid} year={year} value={(driver) => driver.team} />
			:	<Rows rows={last.rows} year={year} value={(driver) => driver.time ?? '–'} />}
		</div>
	);
}
