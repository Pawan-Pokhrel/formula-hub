'use client';

import TyreRing from '@/components/ui/TyreRing';
import { nextLap, scoreSoFar } from '@/lib/race/forecast';
import { lapTime } from '@/lib/race/names';
import { useState } from 'react';
import { FaSortDown, FaSortUp } from 'react-icons/fa';

const COLUMNS = [
	{ id: 'place', label: 'Driver', left: true },
	{ id: 'last', label: 'Last lap' },
	{ id: 'guess', label: 'Next lap' },
	{ id: 'change', label: 'Change' },
	{ id: 'miss', label: 'Last miss', wide: true },
	{ id: 'average', label: 'Average miss' },
];

/** Every car's next lap in one table. Any column sorts it. */
export default function Everyone({ race, board, forecast, second, neutral, car, onChoose }) {
	const [sort, setSort] = useState({ by: 'place', down: false });
	const rows = board
		.filter((row) => row.active)
		.map((row) => {
			const next = nextLap(race, row.id, forecast, second);
			const score = scoreSoFar(race, row.id, forecast, second, neutral);
			return {
				id: row.id,
				place: row.position,
				tyre: race.tyreOn(row.id, next.lap),
				last: next.last?.time ?? null,
				guess: next.guess,
				change: next.guess && next.last?.time ? next.guess - next.last.time : null,
				miss: score.list.at(-1)?.model ?? null,
				average: score.model,
			};
		})
		.sort((a, b) => {
			const [x, y] = [a[sort.by], b[sort.by]];
			if (x === null || y === null) return (x === null) - (y === null);
			return (x - y) * (sort.down ? -1 : 1);
		});
	const press = (by) => setSort((now) => ({ by, down: now.by === by && !now.down }));
	const seconds = (value) => (value === null ? '–' : value.toFixed(2));
	return (
		<div tabIndex={0} role="region" aria-label="Every driver" className="relative overflow-x-auto">
			<table className="w-full text-[15px] tabular-nums">
				<thead className="text-[13px] text-text-2">
					<tr>
						{COLUMNS.map((column) => {
							const on = sort.by === column.id;
							return (
								<th key={column.id} scope="col" aria-sort={on ? (sort.down ? 'descending' : 'ascending') : 'none'} className={`font-medium ${column.left ? 'text-left' : 'text-right'} ${column.wide ? 'max-sm:hidden' : ''}`}>
									<button type="button" onClick={() => press(column.id)} className={`inline-flex min-h-10 items-center gap-1 rounded-lg px-2 hover:text-white ${on ? 'text-white' : ''}`}>
										{column.label}
										{on && (sort.down ? <FaSortDown aria-hidden /> : <FaSortUp aria-hidden />)}
									</button>
								</th>
							);
						})}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => {
						const driver = race.drivers[row.id];
						const on = row.id === car;
						return (
							<tr key={row.id} className={`border-t border-white/8 ${on ? 'bg-white/10' : ''}`}>
								<th scope="row" className="text-left font-semibold">
									<button type="button" aria-pressed={on} onClick={() => onChoose(row.id)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-white/8">
										<span className="w-5 text-text-2">{row.place}</span>
										<span aria-hidden className="h-5 w-1 rounded-full" style={{ background: driver.color }} />
										<span className="max-sm:hidden">{driver.surname}</span>
										<span className="sm:hidden">{row.id}</span>
										{row.tyre && <TyreRing compound={row.tyre.compound} size={18} className="max-sm:hidden" />}
									</button>
								</th>
								<td className="px-2 text-right text-text-2">{lapTime(row.last, 1)}</td>
								<td className="px-2 text-right font-bold">{lapTime(row.guess, 1)}</td>
								<td className={`px-2 text-right ${row.change === null || Math.abs(row.change) < 0.005 ? 'text-text-2' : row.change < 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{row.change === null ? '–' : `${row.change < 0 ? '−' : '+'}${Math.abs(row.change).toFixed(2)}`}</td>
								<td className="px-2 text-right text-text-2 max-sm:hidden">{seconds(row.miss)}</td>
								<td className="px-2 text-right">{seconds(row.average)}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
