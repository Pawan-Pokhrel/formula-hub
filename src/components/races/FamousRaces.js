import Circuit from '@/components/ui/Circuit';
import TeamSurface from '@/components/ui/TeamSurface';
import { raceHref } from '@/lib/nav';
import { getTeamColor } from '@/lib/teams';
import { FaPlay } from 'react-icons/fa';

/** One race and why to watch it, on the winner's colour. It opens just before the moment. */
export function FamousRace({ race }) {
	return (
		<TeamSurface
			color={getTeamColor(race.team, race.year)}
			kind="plate"
			href={raceHref(race.year, race.round, 'replay', { t: race.t || null, drivers: race.cars })}
			className="famous-race h-full"
			bodyClass="h-full p-5 max-sm:p-4"
			ghost={String(race.year).slice(2)}
			ghostClass="-right-1 -bottom-3 text-[120px] sm:text-[150px]"
		>
			<div className="relative z-10 flex h-full min-h-[136px] flex-col max-sm:min-h-[92px]">
				<div className="flex items-start justify-between gap-3">
					<h3 className="leading-tight drop-shadow">
						<span className="block text-sm font-semibold text-white/90">{race.year}</span>
						<span className="block text-xl font-bold tracking-[-0.01em] sm:text-2xl">{race.name}</span>
					</h3>
					<Circuit race={race.circuit} weight={3} className="h-14 w-14 shrink-0 text-white drop-shadow-[0_4px_14px_rgb(0_0_0/0.5)] sm:h-16 sm:w-16" />
				</div>
				<p className="mt-3 max-w-[34ch] text-[15px] leading-snug text-pretty">{race.line}</p>
				<p aria-hidden className="mt-auto pt-4 max-sm:hidden">
					<span className="pill">
						<FaPlay className="!text-white" /> Watch it
					</span>
				</p>
			</div>
		</TeamSurface>
	);
}

export default function FamousRaces({ races, className = '' }) {
	return (
		<ul className={`grid gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 ${className}`}>
			{races.map((race) => (
				<li key={`${race.year}-${race.round}`}>
					<FamousRace race={race} />
				</li>
			))}
		</ul>
	);
}
