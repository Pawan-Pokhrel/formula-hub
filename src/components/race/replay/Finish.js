'use client';

import Button from '@/components/ui/Button';
import Photo from '@/components/ui/Photo';
import TeamSurface from '@/components/ui/TeamSurface';
import { raceHref } from '@/lib/nav';
import { lapTime, ordinal } from '@/lib/race/names';
import { resultOf } from '@/lib/race/result';
import { FaRedo, FaTimes, FaTrophy } from 'react-icons/fa';
import { usePlayerActions } from '../Player';
import { useRace } from '../RaceProvider';

/** The end of the race: the podium, the fastest lap, and what the stewards changed. */
export default function Finish({ onClose }) {
	const { race, year, round } = useRace();
	const { lastLap } = usePlayerActions();
	const { podium, dropped, disqualified } = resultOf(race);
	const fastest = race.fastest(race.end);
	const notes = [
		...dropped.map((row) => `${race.short(row.car)} crossed the line ${ordinal(row.atLine)} and is classified ${ordinal(row.official)}.`),
		...disqualified.map((row) => `${race.short(row.car)} finished ${ordinal(row.atLine)} and was disqualified.`),
	];
	const [winner, ...others] = podium;
	if (!winner) return null;
	return (
		<section aria-label="Result" className="animate-finish-in absolute inset-0 z-10 grid place-items-center overflow-y-auto bg-black/55 p-3 sm:p-4">
			<div className="panel relative w-full max-w-xl p-3 sm:p-5">
				<button type="button" onClick={onClose} aria-label="Close the result" className="absolute top-3 right-3 z-30 grid h-11 w-11 place-items-center rounded-full bg-black/40 text-white/85 hover:bg-black/70 hover:text-white">
					<FaTimes aria-hidden />
				</button>
				<Place row={winner} race={race} first />
				<div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:mt-3 sm:gap-3">
					{others.map((row) => (
						<Place key={row.car} row={row} race={race} />
					))}
				</div>
				{fastest && !race.estimated && (
					<p className="mt-3 text-[15px] sm:mt-4">
						Fastest lap: <span className="font-semibold">{race.short(fastest.car)}</span>, <span className="font-semibold text-best tabular-nums">{lapTime(fastest.time)}</span> on lap {fastest.lap}
					</p>
				)}
				{notes.map((note) => (
					<p key={note} className="mt-1.5 text-[15px] text-text-2">{note}</p>
				))}
				<div className="mt-3 flex flex-wrap gap-3 sm:mt-5">
					<Button look="red" onClick={lastLap}><FaRedo aria-hidden className="-scale-x-100" /> Watch the last lap again</Button>
					<Button href={raceHref(year, round, 'laps')} className="max-sm:hidden">See every lap</Button>
				</div>
			</div>
		</section>
	);
}

function Place({ row, race, first = false }) {
	const driver = race.drivers[row.car];
	return (
		<TeamSurface color={driver.color} kind="plate" ghost={row.official} ghostClass={first ? 'right-14 top-3 text-[86px] sm:text-[150px]' : 'right-2 top-2 text-[60px] sm:text-[92px]'} bodyClass={first ? 'flex min-h-28 flex-col justify-end p-3.5 sm:min-h-40 sm:p-5' : 'flex min-h-20 flex-col justify-end p-3 sm:min-h-28 sm:p-3.5'}>
			{first && <p className="mb-auto inline-flex items-center gap-2 pb-1 text-[15px] font-semibold text-gold"><FaTrophy aria-hidden /> Winner</p>}
			<div className="flex items-end gap-3">
				{first && <Photo className="max-sm:hidden!" code={race.year === 2026 ? row.car : null} number={driver.number} color={driver.color} size={64} />}
				<div className="min-w-0">
					<p className={`font-script leading-none ${first ? 'text-3xl' : 'text-xl'}`}>{driver.name.split(' ')[0]}</p>
					<p className={`mt-1 truncate font-hero leading-none font-black uppercase ${first ? 'text-3xl' : 'text-lg'}`}>{driver.surname}</p>
					<p className="mt-1.5 text-[13px] font-semibold tabular-nums">{first ? driver.team : `${ordinal(row.official)} ${row.gap}`}</p>
				</div>
			</div>
		</TeamSurface>
	);
}
