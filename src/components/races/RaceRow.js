'use client';

import Link from '@/components/common/IntentLink';
import { RACE_STATES } from '@/components/race/RacePicker';
import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import Flag from '@/components/ui/Flag';
import Photo from '@/components/ui/Photo';
import { getCountryCode } from '@/lib/circuits';
import { teamVars } from '@/lib/color';
import { RACE_VIEWS, loginHref, raceHref } from '@/lib/nav';
import { NO_POSITIONS, canPrepare, canWatch, resultTime } from '@/lib/races/find';
import { shortRace } from '@/lib/season';
import { CURRENT_SEASON } from '@/lib/teams';
import { useAuth } from '@/providers/AuthProvider';
import { FaChevronDown, FaRegStar, FaStar, FaTrophy } from 'react-icons/fa';
import { usePrepareRace } from './usePrepareRace';

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Why a race can or can't be watched. */
const WHY = {
	ready: 'Every car’s position for every second, as it was measured. It opens at once.',
	estimated: 'Nobody publishes every car’s position for this race, so its replay is worked out from what is public: the lap times, or only the result.',
	preparing: 'We are fetching every car’s position for every second. This takes a few minutes.',
	possible: 'It has to be prepared once, which takes a few minutes. After that it opens at once for everyone.',
	guess: NO_POSITIONS,
	absent: 'This race isn’t in our replay library yet. The result is here.',
	none: 'Replays need every car’s position for every second, and those exist from 2018 on. The result is all there is.',
	upcoming: 'The replay can be prepared a few hours after the finish.',
};

/** Our photos are from this season; for any other the code does the work. */
export function Face({ year, driver, size }) {
	if (year === CURRENT_SEASON) return <Photo code={driver.code} color={driver.color} size={size} />;
	return (
		<span aria-hidden className="driver-photo grid shrink-0 place-items-center rounded-xl font-hero font-black text-white" style={{ ...teamVars(driver.color), width: size, height: size, fontSize: Math.max(12, size * 0.29) }}>
			{driver.code ?? driver.name.split(' ').at(-1).slice(0, 3).toUpperCase()}
		</span>
	);
}

export const rowId = ({ year, round }) => `race-${year}-${round}`;

const surname = (name) => name.split(' ').slice(1).join(' ') || name;

export function Podium({ race }) {
	return (
		<ol className="grid gap-2.5 sm:grid-cols-3">
			{race.podium.map((driver) => (
				<li key={driver.name} style={teamVars(driver.color)} className="standing relative flex items-center gap-3 overflow-hidden rounded-2xl border border-white/18 p-3">
					<Face year={race.year} driver={driver} size={48} />
					<span className="min-w-0 flex-1">
						<span className="block truncate text-base font-bold">{driver.name}</span>
						<span className="block truncate text-[13px] text-white/90">{driver.team}</span>
						<span className="block text-sm font-semibold tabular-nums">{resultTime(driver)}</span>
					</span>
					<span aria-hidden className={`mr-1 font-hero text-[40px] leading-none font-black ${driver.position === 1 ? 'text-gold' : 'text-white/40'}`}>
						{driver.position}
					</span>
					<span className="sr-only">{`finished in place ${driver.position}`}</span>
				</li>
			))}
		</ol>
	);
}

function Prepare({ race, onReady }) {
	const { isAuthenticated } = useAuth();
	const { busy, message, waited, error, start } = usePrepareRace(race, onReady);
	if (busy) {
		return (
			<p role="status" className="flex min-h-11 items-center gap-3 text-[15px]">
				<span aria-hidden className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-red" />
				<span>
					{message || 'Preparing this race. You can leave the page open.'} <span aria-hidden className="text-text-2 tabular-nums">{waited}</span>
				</span>
			</p>
		);
	}
	return (
		<div className="flex flex-wrap items-center gap-3">
			{isAuthenticated ?
				<Button look="red" onClick={start}>{error ? 'Try again' : 'Prepare this race'}</Button>
			:	<Button look="red" href={loginHref(`/races?season=${race.year}`)}>Sign in to prepare it</Button>}
			{error && <p role="alert" className="text-[15px] text-red-200">{error.message}</p>}
		</div>
	);
}

function Details({ race, onReady, onSave }) {
	return (
		<div id={`${rowId(race)}-more`} className="grid gap-5 border-t border-white/12 bg-black/35 p-4 md:p-6">
			{race.podium.length > 0 && <Podium race={race} />}
			<div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
				<div className="min-w-0 flex-1 basis-72">
					<p className="text-[15px]">
						{race.date && LONG.format(new Date(race.date))}
						{race.circuit && `, ${race.circuit.circuit_name}, ${race.circuit.location}`}
						{race.circuit?.laps ? `, ${race.circuit.laps} laps` : ''}
					</p>
					<p className="mt-1 max-w-2xl text-[15px] text-text-2">{WHY[race.state]}</p>
				</div>
				<div className="flex flex-wrap gap-2.5">
					{canWatch(race) &&
						RACE_VIEWS.map((view, i) => (
							<Button key={view.id} look={i ? 'glass' : 'red'} href={raceHref(race.year, race.round, view.id)}>
								{view.label}
							</Button>
						))}
					{(canPrepare(race) || race.state === 'preparing') && <Prepare race={race} onReady={onReady} />}
					{(canWatch(race) || race.saved) && (
						<Button onClick={onSave} aria-pressed={race.saved} className="sm:hidden">
							{race.saved ? <FaStar aria-hidden className="text-gold" /> : <FaRegStar aria-hidden />} {race.saved ? 'Saved' : 'Save'}
						</Button>
					)}
					{race.podium.length > 0 && (
						<Button look="quiet" href={`/standings?season=${race.year}&round=${race.round}`}>
							Standings after it
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}

/** One round. The row opens the race when it can be watched, and its details when it can't. */
export default function RaceRow({ race, open, onToggle, onSave, onReady }) {
	const [winner] = race.podium;
	const name = shortRace(race.race_name);
	const state = RACE_STATES[race.state];
	const cover = "text-left after:absolute after:inset-0 after:content-['']";
	const title = (
		<>
			<span className="sm:hidden">{name}</span>
			<span className="max-sm:hidden">{race.race_name}</span>
		</>
	);
	return (
		<li id={rowId(race)} className={`scroll-mt-28 overflow-hidden rounded-2xl border transition-ui ${open ? 'border-white/45' : 'border-white/12 hover:border-white/40'}`}>
			<div style={winner && teamVars(winner.color)} className={`relative flex min-h-16 items-center gap-2 pr-0 pl-3 sm:gap-5 sm:pr-1.5 sm:pl-5 md:min-h-[78px] ${winner ? 'standing' : 'bg-white/4'}`}>
				<p className="w-12 shrink-0 text-[13px] leading-tight font-semibold sm:w-18 sm:text-[15px]">
					<span className="sr-only">Round {race.round}, </span>
					{race.date ? DAY.format(new Date(race.date)) : '–'}
					<span aria-hidden className="block text-[13px] font-medium text-white/85 max-sm:hidden">Round {race.round}</span>
				</p>
				<Circuit race={race} weight={3.5} className="h-12 w-12 shrink-0 text-white/90 max-md:hidden" />
				<div className="min-w-0 flex-1">
					<h3 className="flex items-center gap-1.5 text-[15px] leading-tight font-bold sm:gap-2.5 sm:text-lg">
						<Flag code={getCountryCode(race.circuit?.country)} className="max-sm:hidden" />
						{canWatch(race) ?
							<Link href={raceHref(race.year, race.round, 'replay')} className={`truncate ${cover}`}>
								{title}
							</Link>
						:	<button type="button" onClick={onToggle} aria-expanded={open} className={`truncate ${cover}`}>
								{title}
							</button>
						}
						{race.sprint && <span className="rounded-md border border-white/40 bg-black/40 px-1.5 py-0.5 text-xs font-bold max-sm:px-1">S<span className="max-sm:sr-only">print</span></span>}
					</h3>
					<p className={`mt-0.5 text-[13px] font-medium lg:hidden ${state.look}`}>{state.label}</p>
					<p className="truncate text-[13px] text-white/85 max-lg:hidden">{[race.circuit?.circuit_name, race.circuit?.country].filter(Boolean).join(', ')}</p>
				</div>
				{winner && (
					<p className="flex shrink-0 items-center gap-3 md:w-56">
						<span className="max-md:hidden">
							<Face year={race.year} driver={winner} size={44} />
						</span>
						<span className="min-w-0 text-sm font-semibold sm:text-[15px]">
							<span className="flex items-center gap-1.5">
								<FaTrophy aria-hidden className="shrink-0 text-xs text-gold max-sm:hidden" />
								<span className="sr-only">Won by</span>
								<span className="truncate">{surname(winner.name)}</span>
							</span>
							<span className="block truncate text-[13px] font-medium text-white/85 max-md:hidden">{winner.team}</span>
						</span>
					</p>
				)}
				<p className={`w-34 shrink-0 text-right text-[13px] font-semibold max-lg:hidden ${state.look}`}>{state.label}</p>
				<div className="relative z-10 flex shrink-0">
					{canWatch(race) || race.saved ?
						<button type="button" onClick={onSave} aria-pressed={race.saved} aria-label={`Save ${race.race_name}`} className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-black/40 hover:text-white max-sm:hidden">
							{race.saved ? <FaStar aria-hidden className="text-gold" /> : <FaRegStar aria-hidden />}
						</button>
					:	<span aria-hidden className="w-11 max-sm:hidden" />}
					<button
						type="button"
						onClick={onToggle}
						aria-expanded={open}
						aria-controls={open ? `${rowId(race)}-more` : undefined}
						aria-label={`Details of the ${race.race_name}`}
						className="grid h-11 w-11 place-items-center rounded-full text-white/80 hover:bg-black/40 hover:text-white"
					>
						<FaChevronDown aria-hidden className={`text-sm transition-transform duration-200 calm:duration-0 ${open ? 'rotate-180' : ''}`} />
					</button>
				</div>
			</div>
			{open && <Details race={race} onReady={onReady} onSave={onSave} />}
		</li>
	);
}
