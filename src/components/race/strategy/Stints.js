import { tyreColor, tyreLetter, tyreName } from '@/components/ui/TyreRing';
import { stintsOf } from '../replay/DriverPanel';

const LETTERS_FROM = 5; // laps a block needs before its number fits

/** Every car's sets of tyres up to now, one block for each stint, in race order. */
export default function Stints({ race, board, second, car, onChoose }) {
	const { totalLaps } = race;
	const every = totalLaps > 60 ? 10 : 5;
	const now = race.lapAt(second);
	const share = (laps) => `${(laps / totalLaps) * 100}%`;
	return (
		<div className="grid grid-cols-[3.4rem_minmax(0,1fr)] gap-x-2">
			<span />
			<div aria-hidden className="relative h-5 text-xs text-white/60 tabular-nums">
				{Array.from({ length: Math.floor(totalLaps / every) }, (_, i) => (i + 1) * every).map((lap) => (
					<span key={lap} className="absolute -translate-x-1/2" style={{ left: share(lap) }}>{lap}</span>
				))}
			</div>
			{board.map((row) => {
				const driver = race.drivers[row.id];
				const lap = second === 0 ? 0 : race.lapOf(row, second);
				const stints = stintsOf(race, row.id, lap);
				const on = row.id === car;
				return (
					<div key={row.id} className="contents">
						<button
							type="button"
							onClick={() => onChoose(row.id)}
							aria-pressed={on}
							title={driver.name}
							className={`flex h-7 items-center gap-1.5 rounded-md px-1.5 text-[13px] font-bold ${on ? 'bg-white text-black' : row.active ? 'hover:bg-white/10' : 'text-white/55 hover:bg-white/10'}`}
						>
							<span aria-hidden className="h-3.5 w-1 rounded-full" style={{ background: driver.color }} />
							{row.id}
						</button>
						<div
							role="img"
							aria-label={`${driver.surname}: ${stints.map((one) => `${tyreName(one.compound)}, laps ${one.from} to ${one.to}`).join('; ') || 'no laps yet'}`}
							className={`relative h-7 py-[3px] ${row.active ? '' : 'opacity-50'}`}
						>
							<span className="absolute inset-x-0 inset-y-[3px] rounded-md bg-white/5" />
							{stints.map((one) => (
								<span
									key={one.from}
									className="absolute inset-y-[3px] flex items-center justify-center overflow-hidden rounded-[5px] text-xs font-bold text-black"
									style={{ left: share(one.from - 1), width: `calc(${share(one.to - one.from + 1)} - 2px)`, background: tyreColor(one.compound), opacity: car && !on ? 0.72 : 1 }}
								>
									{one.to - one.from + 1 >= LETTERS_FROM && `${tyreLetter(one.compound)}${one.to - one.from + 1}`}
								</span>
							))}
							{second > 0 && <span aria-hidden className="absolute inset-y-0 w-px bg-white/70" style={{ left: share(now) }} />}
						</div>
					</div>
				);
			})}
		</div>
	);
}
