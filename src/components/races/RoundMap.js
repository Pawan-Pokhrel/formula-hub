import Circuit from '@/components/ui/Circuit';
import { getCircuitDrawing } from '@/lib/circuits';
import { teamVars } from '@/lib/color';
import { shortRace } from '@/lib/season';
import { rowId } from './RaceRow';

/**
 * A season at a glance: every round as its circuit, on the colour of the team that won it.
 * Pressing one opens its row in the list below.
 */
export default function RoundMap({ races, shown, open, onPick }) {
	return (
		<ol className="round-map" style={{ '--half': Math.ceil(races.length / 2) }} aria-label="Rounds of the season">
			{races.map((race) => {
				const [winner] = race.podium;
				const here = shown.has(race.round);
				const name = shortRace(race.race_name);
				return (
					<li key={race.round}>
						<button
							type="button"
							disabled={!here}
							aria-expanded={here ? open === race.round : undefined}
							aria-controls={here ? rowId(race) : undefined}
							onClick={() => onPick(race.round)}
							title={winner ? `${race.race_name}, won by ${winner.name}` : race.race_name}
							style={winner && teamVars(winner.color)}
							className={`press relative flex h-[88px] w-full flex-col items-center justify-between overflow-hidden rounded-xl border px-1 pt-2 pb-1.5 transition-ui disabled:opacity-35 md:h-[104px] ${
								winner ? 'bg-[linear-gradient(165deg,rgb(var(--t)),rgb(var(--c)/0.45))]' : 'border-dashed bg-white/4'
							} ${open === race.round ? 'border-white' : 'border-white/18 enabled:hover:border-white/70 enabled:hover:brightness-115'}`}
						>
							{getCircuitDrawing(race) ?
								<Circuit race={race} weight={4} className="h-11 w-11 text-white md:h-14 md:w-14" />
							:	<span className="grid h-11 place-items-center font-hero text-2xl font-black md:h-14">{race.round}</span>}
							<span className="w-full truncate text-center text-xs font-semibold">{name}</span>
						</button>
					</li>
				);
			})}
		</ol>
	);
}
