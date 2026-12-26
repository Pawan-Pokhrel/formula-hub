import Photo from '@/components/ui/Photo';
import { gapText, lapTime } from '@/lib/race/names';
import { onBlack } from '@/lib/color';
import { FaCheck, FaTrophy } from 'react-icons/fa';

/** They never took the start, so they had no place on the grid and none in the pit lane. */
const NO_START = ['DNS', 'DNQ'];
const HEADS = { race: ['Time', 'Start'], sprint: ['Time', 'Best'], practice: ['Best', 'Gap'], qualifying: ['Q1', 'Q2', 'Q3'] };

function cells(row, session) {
	const own = session.own.get(row.id);
	if (session.kind === 'qualifying') return row.parts.map((part) => part ?? '–');
	if (session.kind === 'practice') return [lapTime(own?.lap), own?.lap && own.lap !== session.best.lap ? gapText(own.lap - session.best.lap, 3) : ''];
	if (session.kind === 'sprint') return session.hasLaps ? [row.gap ?? '–', lapTime(own?.lap)] : [row.gap ?? '–'];
	const moved = row.place && row.grid ? row.grid - row.place : 0;
	return [
		row.gap ?? '–',
		row.grid ?
			<span key="grid">
				{row.grid}
				{moved !== 0 && <span className={`ml-1.5 text-xs font-semibold ${moved > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{moved > 0 ? `▲${moved}` : `▼${-moved}`}</span>}
			</span>
		: NO_START.includes(row.label) ? '–'
		: 'Pits',
	];
}

/** Everyone in one list. Pressing a row adds that driver to the charts. */
export default function Result({ session, shown, onToggle }) {
	const heads = session.kind === 'sprint' && !session.hasLaps ? ['Time'] : HEADS[session.kind];
	const can = session.hasLaps;
	// Three times and a name don't fit side by side on a phone, so there they go under the name.
	const stacked = session.kind === 'qualifying';
	return (
		<table className="w-full text-sm">
			<caption className="sr-only">Result of this session{can ? '. Press a driver to add them to the charts' : ''}</caption>
			<thead>
				<tr className="text-left text-[13px] text-text-2">
					<th scope="col" className="w-12 pr-2 pb-2 pl-2 font-medium">Pos</th>
					<th scope="col" className="pb-2 font-medium">Driver</th>
					{heads.map((head) => (
						<th key={head} scope="col" className={`pb-2 pr-3 text-right font-medium ${stacked ? 'max-sm:hidden' : ''}`}>{head}</th>
					))}
				</tr>
			</thead>
			<tbody>
				{session.people.map((row, i) => {
					const on = shown.includes(row.id);
					const name = (
						<>
							<span aria-hidden className="h-7 w-1 shrink-0 rounded-full" style={{ background: row.color }} />
							<span className="min-w-0">
								<span className="block truncate font-semibold">{row.surname}</span>
								<span className="block truncate text-[13px] leading-tight text-text-2">{row.team}</span>
								{stacked && (
									<span className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-white/85 sm:hidden">
										{heads.map((head, at) => row.parts[at] && <span key={head}><span className="text-text-2">{head}</span> {row.parts[at]}</span>)}
									</span>
								)}
							</span>
						</>
					);
					return (
						<tr key={`${row.id}-${i}`} className={`border-t border-white/8 tabular-nums transition-colors ${on ? 'bg-white/10' : can ? 'hover:bg-white/6' : ''}`}>
							<td className="py-1 pr-2 pl-2 font-bold">{row.label === '1' && session.kind === 'race' ? <><FaTrophy aria-hidden className="text-gold" /><span className="sr-only">1</span></> : row.label}</td>
							<th scope="row" className="py-1 text-left font-normal max-sm:w-full max-sm:max-w-0">
								{can ?
									<button type="button" aria-pressed={on} onClick={() => onToggle(row.id)} className="flex min-h-10 w-full items-center gap-2.5 pr-2.5 text-left">
										{name}
										{on && <FaCheck aria-hidden className="ml-auto shrink-0 text-xs" style={{ color: onBlack(row.color) }} />}
									</button>
								:	<span className="flex min-h-10 items-center gap-2.5">{name}</span>}
							</th>
							{cells(row, session).map((cell, at) => (
								<td key={heads[at]} className={`py-1 pr-3 text-right text-white/85 ${stacked ? 'max-sm:hidden' : ''} ${row.place ? 'whitespace-nowrap' : 'sm:whitespace-nowrap'}`}>{cell}</td>
							))}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}

/** The drivers in the charts, as chips that take them away again. */
export function Shown({ people, onToggle }) {
	return (
		<ul className="flex flex-wrap gap-2">
			{people.map((row) => (
				<li key={row.id}>
					<button type="button" onClick={() => onToggle(row.id)} title={`Take ${row.name} out of the charts`} className="group flex h-11 items-center gap-2.5 rounded-full border border-white/20 bg-black/40 py-1 pr-4 pl-1.5 text-sm font-semibold hover:border-white/50">
						<Photo code={null} number={row.code} color={row.color} size={32} className="rounded-full! text-[11px]!" />
						{row.surname}
						<span className="sr-only">, take out of the charts</span>
					</button>
				</li>
			))}
		</ul>
	);
}
