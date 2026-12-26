'use client';

import RaceRow from '@/components/races/RaceRow';
import { useAsk } from '@/components/profile/SessionGuard';
import Button from '@/components/ui/Button';
import { Empty, Failed, Slot, Slots } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import api from '@/lib/api/api';
import { getTrackSessions, toggleTrackFavorite } from '@/lib/api/trackApi';
import { raceRows } from '@/lib/races/rows';
import toast from '@/lib/toast';
import { useCallback, useEffect, useState } from 'react';

const SHOW = [
	{ value: 'all', label: 'All' },
	{ value: 'saved', label: 'Saved' },
];

/** Every race of the account with its podium, season by season, newest season first. */
async function load(ask) {
	const mine = await ask(getTrackSessions);
	const years = [...new Set(mine.map((race) => race.year))].sort((a, b) => b - a);
	const seasons = await Promise.all(years.map((year) => api.get(`/races/${year}`).then(({ data }) => raceRows(data.data, year))));
	return seasons.map((races, at) => ({
		year: years[at],
		races: races.filter((race) => mine.some((one) => one.year === race.year && one.round === race.round)),
	}));
}

export default function MyRaces() {
	const ask = useAsk();
	const [seasons, setSeasons] = useState(null);
	const [error, setError] = useState(null);
	const [show, setShow] = useState('all');
	const [open, setOpen] = useState(null);

	const refresh = useCallback(() => load(ask).then(setSeasons, setError), [ask]);
	useEffect(() => {
		let gone = false;
		load(ask).then(
			(found) => !gone && setSeasons(found),
			(reason) => !gone && setError(reason)
		);
		return () => {
			gone = true;
		};
	}, [ask]);

	const save = async (race) => {
		const set = (saved) =>
			setSeasons((now) => now.map((season) => (season.year === race.year ? { ...season, races: season.races.map((one) => (one.round === race.round ? { ...one, saved } : one)) } : season)));
		set(!race.saved);
		try {
			set(Boolean((await ask(() => toggleTrackFavorite(race.year, race.round))).is_favorite));
		} catch (reason) {
			set(race.saved);
			toast.error(reason.message, { id: 'save-race' });
		}
	};

	if (error) {
		return (
			<Failed
				what="your races"
				error={error}
				onRetry={() => {
					setError(null);
					refresh();
				}}
			/>
		);
	}
	if (!seasons) {
		return (
			<Slots label="Loading your races" className="space-y-2">
				{[0, 1, 2, 3].map((at) => (
					<Slot key={at} className="h-[78px] rounded-2xl" />
				))}
			</Slots>
		);
	}
	const shown = seasons.map((season) => ({ ...season, races: season.races.filter((race) => show === 'all' || race.saved) })).filter((season) => season.races.length);
	return (
		<>
			{seasons.length > 0 && <Tabs as="choice" label="Show" items={SHOW} value={show} onChange={setShow} className="mb-6" />}
			{!shown.length ?
				<Empty title={seasons.length ? 'No race is saved' : 'No races yet'} action={<Button look="red" href="/races">Choose a race</Button>}>
					Press the star on a race to keep it here. Races you have prepared are here too.
				</Empty>
			:	shown.map(({ year, races }) => (
					<section key={year} className="mb-9">
						<h2 className="mb-3 text-xl font-bold">{year}</h2>
						<ol className="space-y-2">
							{races.map((race) => {
								const id = `${year}-${race.round}`;
								return (
									<RaceRow key={id} race={race} open={open === id} onToggle={() => setOpen(open === id ? null : id)} onSave={() => save(race)} onReady={refresh} />
								);
							})}
						</ol>
					</section>
				))
			}
		</>
	);
}
