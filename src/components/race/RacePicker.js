'use client';

import Link from '@/components/common/IntentLink';
import Flag from '@/components/ui/Flag';
import Select from '@/components/ui/Select';
import { Failed, Slot, Slots } from '@/components/ui/State';
import api from '@/lib/api/api';
import { getCountryCode } from '@/lib/circuits';
import { RACE_VIEWS, raceHref } from '@/lib/nav';
import { CURRENT_SEASON } from '@/lib/teams';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const FIRST_REPLAY_SEASON = 2018;
const SEASONS = Array.from({ length: CURRENT_SEASON - FIRST_REPLAY_SEASON + 1 }, (_, i) => CURRENT_SEASON - i);
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const RACE_STATES = {
	ready: { label: 'Ready to watch', look: 'text-emerald-300' },
	estimated: { label: 'Estimated replay', look: 'text-amber-200' },
	preparing: { label: 'Being prepared', look: 'text-sky-300' },
	possible: { label: 'Can be prepared', look: 'text-white/70' },
	guess: { label: 'Can be estimated', look: 'text-white/70' },
	absent: { label: 'No replay yet', look: 'text-white/60' },
	none: { label: 'No timing data', look: 'text-white/60' },
	upcoming: { label: 'Still to come', look: 'text-white/60' },
};

/** Another race, in the view that is open now. */
export default function RacePicker({ year: first, round, onPick }) {
	const [year, setYear] = useState(first);
	const [state, setState] = useState({});
	const [attempt, setAttempt] = useState(0);
	const path = usePathname();
	const view = RACE_VIEWS.find(({ id }) => path.endsWith(`/${id}`))?.id ?? 'replay';

	useEffect(() => {
		const stop = new AbortController();
		api.get(`/races/${year}`, { signal: stop.signal })
			.then(({ data }) => setState({ year, races: data.data }))
			.catch((error) => !stop.signal.aborted && setState({ year, error }));
		return () => stop.abort();
	}, [year, attempt]);

	const { races, error } = state.year === year ? state : {};
	return (
		<>
			<Select label="Season" value={year} onChange={setYear} options={SEASONS.map((value) => ({ value, label: String(value) }))} className="mb-5 max-w-48" />
			{error ?
				<Failed what={`the races of ${year}`} error={error} onRetry={() => setAttempt((n) => n + 1)} />
			: !races ?
				<Slots label="Loading races" className="grid gap-2 sm:grid-cols-2">
					{Array.from({ length: 12 }, (_, i) => (
						<Slot key={i} className="h-16" />
					))}
				</Slots>
			:	<ul className="grid gap-2 sm:grid-cols-2">
					{races.map((race) => {
						const here = race.round === round && year === first;
						return (
							<li key={race.round}>
								<Link
									href={raceHref(year, race.round, view)}
									onClick={onPick}
									aria-current={here ? 'true' : undefined}
									className={`flex h-16 items-center gap-3 rounded-xl border px-3 transition-colors ${here ? 'border-red bg-red/20' : 'border-white/12 bg-white/5 hover:border-white/35 hover:bg-white/10'}`}
								>
									<Flag code={getCountryCode(race.circuit?.country)} />
									<span className="min-w-0 flex-1">
										<span className="block truncate text-[15px] font-semibold">{race.race_name}</span>
										<span className={`block text-[13px] ${RACE_STATES[race.state].look}`}>{RACE_STATES[race.state].label}</span>
									</span>
									<span className="text-[13px] text-text-2">{race.date && DAY.format(new Date(race.date))}</span>
								</Link>
							</li>
						);
					})}
				</ul>
			}
		</>
	);
}
