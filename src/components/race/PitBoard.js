import SlotNumber from '@/components/ui/SlotNumber';
import { gapText } from '@/lib/race/names';

/** What the pit wall would hold out for this car: place, gap ahead, lap. */
export default function PitBoard({ race, car, second, fast, small = false, className = '' }) {
	const board = race.board(second);
	const row = car ? board?.find((one) => one.id === car) : board?.[0];
	if (!row) return null;
	const driver = race.drivers[row.id];
	const cells = [
		['Place', row.active ? `P${row.position}` : 'Out', 3],
		row.position === 1 ? ['Behind', gapText(board[1]?.gapAhead ?? null) || '–', 4.4] : ['Ahead', (row.active && gapText(row.gapAhead)) || '–', 4.4],
		['Lap', second > 0 ? `L${race.lapOf(row, second)}` : 'Grid', 3],
	];
	return (
		<div className={`flex overflow-hidden rounded-2xl border border-white/20 bg-black/80 shadow-[0_18px_50px_rgba(0,0,0,0.7)] ${className}`} role="group" aria-label={`Pit board, ${driver.name}`}>
			<span aria-hidden className="w-2" style={{ background: driver.color }} />
			<div className={small ? 'px-2.5 py-1' : 'px-3.5 py-2'}>
				{!small && <p className="text-[13px] font-semibold text-white/75">{driver.surname}</p>}
				<dl className={`flex ${small ? 'gap-2.5' : 'gap-3'}`}>
					{cells.map(([label, value, width]) => (
						<div key={label}>
							<dt className="sr-only">{label}</dt>
							<dd className={`font-hero leading-tight font-black italic ${small ? 'text-lg' : 'text-[26px]'}`}>
								<SlotNumber width={width} still={fast} className="justify-start!">{value}</SlotNumber>
							</dd>
						</div>
					))}
				</dl>
			</div>
		</div>
	);
}
