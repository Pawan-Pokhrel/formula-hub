'use client';

import Arrivals from '@/components/ui/Arrivals';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import PageShell, { PageHeader } from '@/components/ui/PageShell';
import Select from '@/components/ui/Select';
import { Empty } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import { toRgb } from '@/lib/color';
import { setQuery, useQuery } from '@/lib/query';
import { searchDrivers } from '@/lib/season';
import { FaSearch } from 'react-icons/fa';
import DriverCard from './DriverCard';
import DriverHero from './DriverHero';

const SORTS = [
	{ value: 'championship', label: 'Championship' },
	{ value: 'team', label: 'Team' },
];

/** `drivers` come in championship order and `teams` in theirs. */
export default function DriversView({ year, drivers, teams, final, hasStandings }) {
	const query = useQuery();
	const text = query.get('q') ?? '';
	const team = query.get('team') ?? '';
	const sort = query.get('sort') === 'team' || !hasStandings ? 'team' : 'championship';

	const place = new Map(teams.map((item, index) => [item.value, index]));
	const found = searchDrivers(drivers, text)
		.filter((driver) => !team || driver.teamKey === team)
		.sort((a, b) => (sort === 'team' ? (place.get(a.teamKey) ?? 99) - (place.get(b.teamKey) ?? 99) : 0));
	const leader = hasStandings && !text && !team ? drivers[0] : null;
	const rest = leader ? found.filter((driver) => driver !== leader) : found;
	const lamp = toRgb(drivers[0]?.color).join(' ');

	return (
		<PageShell lamps={[lamp, '225 6 0']}>
			<PageHeader
				title={`Drivers of ${year}`}
				lead={`Everyone who raced this season${hasStandings ? ', in championship order' : ''}. Pick one for every round, the fight with their teammate and their career.`}
				motif={<span className="block pr-6 font-hero text-[230px] leading-[0.8] font-black tracking-[-0.06em] italic">{drivers[0]?.number}</span>}
			/>
			<div className="mb-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_260px_auto]">
				<Field
					label="Search"
					type="search"
					autoComplete="off"
					placeholder="Name, number, team or country"
					value={text}
					onChange={(event) => setQuery({ q: event.target.value })}
					end={!text && <FaSearch aria-hidden className="mr-3 text-white/70" />}
					className="sm:max-lg:col-span-2"
				/>
				<Select label="Team" value={team} onChange={(value) => setQuery({ team: value })} options={[{ value: '', label: 'All teams' }, ...teams]} />
				{hasStandings && <Tabs label="Order" as="choice" items={SORTS} value={sort} onChange={(value) => setQuery({ sort: value === 'team' ? 'team' : null })} />}
			</div>
			<p role="status" className="sr-only">
				{found.length} {found.length === 1 ? 'driver' : 'drivers'}
			</p>

			<div data-reads-query>
			{found.length === 0 ?
				<Empty title="Nobody matches that" action={<Button look="red" onClick={() => setQuery({ q: null, team: null })}>Clear</Button>}>
					Try a surname, a number such as 44, a team or a country.
				</Empty>
			:	<Arrivals className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-3">
					{leader && (
						<div className="col-span-full">
							<DriverHero driver={leader} href={`/drivers/${leader.slug}`} as="h2" gold={final} label={final ? `${year} world champion` : 'Leading the championship'} />
						</div>
					)}
					{rest.map((driver) => (
						<DriverCard key={driver.slug ?? driver.code} driver={driver} />
					))}
				</Arrivals>
			}
			</div>
		</PageShell>
	);
}
