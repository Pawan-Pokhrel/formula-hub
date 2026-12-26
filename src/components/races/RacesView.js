'use client';

import MovingRace from '@/components/races/MovingRace';
import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import Field from '@/components/ui/Field';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import Select from '@/components/ui/Select';
import { Empty, Failed } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import api from '@/lib/api/api';
import { toggleTrackFavorite } from '@/lib/api/trackApi';
import { toRgb } from '@/lib/color';
import { loginHref } from '@/lib/nav';
import { setQuery, useQuery } from '@/lib/query';
import { CLIPS, FAMOUS } from '@/lib/races/famous';
import { canWatch, searchRaces, showRaces, withMine } from '@/lib/races/find';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { FaSearch, FaStar } from 'react-icons/fa';
import FamousRaces from './FamousRaces';
import NextRace from './NextRace';
import RaceRow, { rowId } from './RaceRow';
import RoundMap from './RoundMap';

const SHOW = [
	{ value: 'all', label: 'All' },
	{ value: 'ready', label: 'Ready to watch' },
	{ value: 'saved', label: 'Saved', icon: <FaStar aria-hidden className="text-xs" /> },
];
/** On a phone the first of the library; the rest on request. */
const FIRST_FEW = 4;

function Library() {
	const [all, setAll] = useState(false);
	return (
		<Section title="Start with one of these" lead="Twelve races worth your evening, with a line on why. Each opens just before the moment.">
			<FamousRaces races={FAMOUS} className={all ? '' : 'max-sm:[&>li:nth-child(n+5)]:hidden'} />
			{!all && (
				<Button onClick={() => setAll(true)} className="mt-4 w-full sm:!hidden">
					Show {FAMOUS.length - FIRST_FEW} more
				</Button>
			)}
		</Section>
	);
}

/** One season. `races` is null when the server could not be asked. */
function Season({ year, years, races }) {
	const router = useRouter();
	const query = useQuery();
	const { isAuthenticated } = useAuth();
	const [loading, startLoading] = useTransition();
	const [mine, setMine] = useState(null);
	const [picked, setPicked] = useState(null);
	const text = query.get('q') ?? '';
	const show = SHOW.some(({ value }) => value === query.get('show')) ? query.get('show') : 'all';

	// The page is the same for everyone; what this person saved comes with their own request.
	const refresh = useCallback(
		(signal) =>
			api.get(`/races/${year}`, { signal }).then(
				({ data }) => setMine(data.data),
				(error) => !signal?.aborted && setMine((now) => now ?? { error })
			),
		[year]
	);
	useEffect(() => {
		if (!isAuthenticated) return undefined;
		const stop = new AbortController();
		refresh(stop.signal);
		return () => stop.abort();
	}, [isAuthenticated, refresh]);

	const own = isAuthenticated && Array.isArray(mine) ? mine : null;
	const everything = withMine(races ?? [], own);
	const found = showRaces(searchRaces(everything, text), show);
	const ready = everything.filter(canWatch).length;
	const open = found.some((race) => race.round === picked) ? picked : null;

	const save = async (race) => {
		if (!isAuthenticated) {
			toast('Sign in to keep a list of saved races.', { id: 'save-race' });
			return;
		}
		const set = (saved) => setMine((now) => (Array.isArray(now) ? now.map((one) => (one.round === race.round ? { ...one, saved } : one)) : now));
		set(!race.saved);
		try {
			set(Boolean((await toggleTrackFavorite(race.year, race.round)).is_favorite));
		} catch (error) {
			set(race.saved);
			toast.error(error.message, { id: 'save-race' });
		}
	};
	const toSeason = (next) => startLoading(() => router.replace(`/races?${new URLSearchParams({ season: next, ...(show !== 'all' && { show }), ...(text && { q: text }) })}`, { scroll: false }));
	const pick = (round) => {
		setPicked(round);
		requestAnimationFrame(() => document.getElementById(rowId({ year, round }))?.scrollIntoView({ block: 'center' }));
	};

	return (
		<Section
			id="season"
			className="scroll-mt-24"
			title={`The ${year} season`}
			lead={
				!races ? undefined
				: ready ? `${ready === everything.length ? `All ${ready}` : `${ready} of ${everything.length}`} races can be watched now.`
				: `${everything.length} races. None can be watched yet.`
			}
			actions={<Select label="Season" value={year} onChange={toSeason} options={years.map((value) => ({ value, label: String(value) }))} className="w-36" />}
		>
			<div data-reads-query className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
				{!races ?
					<Failed what={`the races of ${year}`} onRetry={() => startLoading(() => router.refresh())} />
				:	<>
						<RoundMap races={everything} shown={new Set(found.map((race) => race.round))} open={open} onPick={pick} />
						<div className="mt-7 mb-4 grid items-end gap-4 sm:grid-cols-[minmax(0,420px)_auto] sm:justify-between">
							<Field
								label="Search this season"
								type="search"
								autoComplete="off"
								placeholder="Race, circuit or country"
								value={text}
								onChange={(event) => setQuery({ q: event.target.value })}
								end={!text && <FaSearch aria-hidden className="mr-3 text-white/70" />}
							/>
							<Tabs label="Show" as="choice" items={SHOW} value={show} onChange={(value) => setQuery({ show: value === 'all' ? null : value })} />
						</div>
						<p role="status" className="sr-only">
							{found.length} {found.length === 1 ? 'race' : 'races'}
						</p>
						{show === 'saved' && !isAuthenticated ?
							<Empty title="Sign in to see your saved races" action={<Button look="red" href={loginHref(`/races?season=${year}&show=saved`)}>Sign in</Button>}>
								Your list is kept with your account.
							</Empty>
						: show === 'saved' && mine?.error ?
							<Failed what="your saved races" error={mine.error} onRetry={() => { setMine(null); refresh(); }} />
						: found.length === 0 ?
							<Empty
								title={show === 'saved' && !text ? `Nothing saved from ${year}` : show === 'ready' && !text ? `No race of ${year} is ready to watch` : 'No race matches that'}
								action={<Button look="red" onClick={() => setQuery({ q: null, show: null })}>Show all of {year}</Button>}
							>
								{show === 'saved' && !text ? 'Press the star on a race to keep it here.'
								: show === 'ready' && !text ? 'Every race of 2021 and 2022 is.'
								: 'Try a circuit such as Monza, or a country.'}
							</Empty>
						:	<ol className="space-y-2">
								{found.map((race) => (
									<RaceRow
										key={race.round}
										race={race}
										open={open === race.round}
										onToggle={() => setPicked(open === race.round ? null : race.round)}
										onSave={() => save(race)}
										onReady={refresh}
									/>
								))}
							</ol>
						}
					</>
				}
			</div>
		</Section>
	);
}

export default function RacesView({ year, years, races, next, over }) {
	const lamp = toRgb(races?.at(-1)?.podium[0]?.color).join(' ');
	return (
		<PageShell lamps={['225 6 0', lamp]}>
			<PageHeader
				title="Races"
				lead="Watch a race again from any second, see who won every one since 1950, and when the next one starts."
				motif={<Circuit race="spa" weight={1} className="h-[300px] w-[420px]" />}
				actions={<Button href="#season">Go to a season</Button>}
			/>
			{next ?
				<div className="grid gap-5 min-[1200px]:grid-cols-[400px_minmax(0,1fr)]">
					<NextRace next={next} />
					<MovingRace clip={CLIPS.abuDhabi} />
				</div>
			:	<>
					<MovingRace clip={CLIPS.abuDhabi} />
					<NextRace next={null} over={over} className="mt-5" />
				</>
			}
			<Library />
			<Season key={year} year={year} years={years} races={races} />
		</PageShell>
	);
}
