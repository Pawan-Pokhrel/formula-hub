import Link from '@/components/common/IntentLink';
import DriverFace from '@/components/common/DriverFace';
import Circuit from '@/components/ui/Circuit';
import { teamVars } from '@/lib/color';
import { CURRENT_DRIVERS } from '@/lib/drivers';
import { YOUR_CALL, raceHref } from '@/lib/nav';
import { FAMOUS } from '@/lib/races/famous';
import { byTeamOrder } from '@/lib/teamOrder';
import { useRaceLinks } from '@/lib/useLastRace';
import { getCarImage, getTeamColor, getTeamLogoPath, getTeams } from '@/lib/teams';
import Image from 'next/image';
import { FaArrowRight, FaChartLine, FaHeadset, FaRegCalendar, FaRegClock, FaRoute, FaTools } from 'react-icons/fa';

const VIEW_ICONS = { replay: FaRoute, laps: FaRegClock, strategy: FaTools, forecast: FaChartLine };

const TILE =
	'group relative flex items-center overflow-hidden rounded-xl border border-white/15 text-white transition-[border-color,filter] hover:border-white/60 hover:brightness-115 focus-visible:brightness-115';
const TILE_PAINT = {
	background: 'linear-gradient(115deg, rgb(var(--t) / 0.98), rgb(var(--c) / 0.85) 60%, rgb(var(--c) / 0.62)), #000',
};

function All({ href, onPick, children }) {
	return (
		<Link
			href={href}
			onClick={onPick}
			className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white"
		>
			{children} <FaArrowRight aria-hidden className="text-xs text-red-400" />
		</Link>
	);
}

export function DriversMenu({ teamOrder, onPick }) {
	const byTeam = byTeamOrder(teamOrder);
	const drivers = [...CURRENT_DRIVERS].sort((a, b) => byTeam(a.teamId, b.teamId) || a.number - b.number);
	return (
		<>
			<ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
				{drivers.map((driver) => {
					const [first, ...rest] = driver.fullName.split(' ');
					return (
						<li key={driver.slug}>
							<Link
								href={`/drivers/${driver.slug}`}
								onClick={onPick}
								className={`${TILE} h-14 gap-3 pr-3 pl-2`}
								style={{ ...teamVars(driver.teamColor), ...TILE_PAINT }}
							>
								<span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/25 bg-black/25">
									<DriverFace code={driver.code} />
								</span>
								<span className="min-w-0 truncate text-sm [text-shadow:0_1px_6px_rgb(0_0_0/0.45)]">
									{first} <span className="font-bold uppercase">{rest.join(' ')}</span>
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
			<All href="/drivers" onPick={onPick}>All drivers</All>
		</>
	);
}

export function TeamsMenu({ teamOrder, onPick }) {
	const byTeam = byTeamOrder(teamOrder);
	const teams = getTeams().sort((a, b) => byTeam(a.id, b.id));
	return (
		<>
			<ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
				{teams.map((team) => (
					<li key={team.id}>
						<Link
							href={`/teams/${team.slug}`}
							onClick={onPick}
							className={`${TILE} h-[92px] items-start justify-between p-3`}
							style={{ ...teamVars(team.color), ...TILE_PAINT }}
						>
							<span className="text-[15px] font-bold [text-shadow:0_1px_6px_rgb(0_0_0/0.45)]">{team.name}</span>
							{getTeamLogoPath(team.id) && (
								<span className="relative h-7 w-7 shrink-0 rounded-full bg-black/30">
									<Image src={getTeamLogoPath(team.id)} alt="" fill sizes="28px" className="object-contain p-1" />
								</span>
							)}
							{getCarImage(team.id) && (
								<span className="absolute inset-x-3 bottom-1.5 h-11 transition-[translate] duration-500 motion-safe:group-hover:translate-x-2">
									<Image src={getCarImage(team.id)} alt="" fill sizes="220px" className="object-contain object-left-bottom" />
								</span>
							)}
						</Link>
					</li>
				))}
			</ul>
			<All href="/teams" onPick={onPick}>All teams</All>
		</>
	);
}

export function RacesMenu({ onPick, calendar }) {
	const { race: last, links } = useRaceLinks();
	return (
		<>
			<h2 className="mb-2 text-sm font-semibold text-white/85">{last.name} {last.year}</h2>
			<ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
				{links.map((view) => {
					const Icon = VIEW_ICONS[view.id];
					return (
						<li key={view.id}>
							<Link
								href={view.href}
								onClick={onPick}
								className="group panel flex h-full items-start gap-3 rounded-xl p-4 transition-colors hover:border-white/40"
							>
								<span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red text-white shadow-[0_0_18px_rgba(225,6,0,0.35)]">
									<Icon aria-hidden />
								</span>
								<span>
									<span className="block text-[15px] font-bold">{view.label}</span>
									<span className="mt-0.5 block text-[13px] text-text-2">{view.note}</span>
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
			<h2 className="mt-5 mb-2 text-sm font-semibold text-white/85">Start with one of these</h2>
			<ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				{FAMOUS.slice(0, 4).map((race) => (
					<li key={race.t}>
						<Link
							href={raceHref(race.year, race.round, 'replay', { t: race.t || null, drivers: race.cars })}
							onClick={onPick}
							className={`${TILE} h-16 justify-between gap-3 px-4`}
							style={{ ...teamVars(getTeamColor(race.team, race.year)), ...TILE_PAINT }}
						>
							<span className="text-[15px] leading-tight font-bold [text-shadow:0_1px_6px_rgb(0_0_0/0.45)]">
								{race.name} {race.year}
							</span>
							<Circuit race={race.circuit} weight={4} className="h-10 w-10 shrink-0" />
						</Link>
					</li>
				))}
			</ul>
			<div className="flex flex-wrap gap-x-3">
				<All href={calendar} onPick={onPick}>
					<FaRegCalendar aria-hidden /> All races and seasons
				</All>
				<All href={YOUR_CALL.href} onPick={onPick}>
					<FaHeadset aria-hidden /> {YOUR_CALL.label}
				</All>
			</div>
		</>
	);
}
