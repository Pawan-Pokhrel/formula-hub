'use client';

import Photo from '@/components/ui/Photo';
import { Failed, Slot, Slots } from '@/components/ui/State';
import { teamVars } from '@/lib/color';
import { FAVORITE_DRIVER_LIMIT, FAVORITE_TEAM_LIMIT } from '@/lib/dashboard/preferences';
import { CURRENT_DRIVERS } from '@/lib/drivers';
import { toggleFavorite } from '@/lib/favorites/useFavoriteSaver';
import { getTeamColor, getTeamLogoPath, getTeams } from '@/lib/teams';
import Image from 'next/image';
import { useId } from 'react';
import { FaCheck } from 'react-icons/fa';

const DRIVERS = [...CURRENT_DRIVERS]
	.sort((a, b) => a.teamName.localeCompare(b.teamName))
	.map((driver) => ({
		id: driver.code,
		name: driver.fullName,
		note: driver.teamName,
		color: driver.teamColor,
		picture: <Photo code={driver.code} number={driver.number} color={driver.teamColor} size={44} />,
	}));

function TeamBadge({ name, color }) {
	const logo = getTeamLogoPath(name);
	return (
		<span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-black/40" style={teamVars(color)}>
			{logo ?
				<Image src={logo} alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain" />
			:	<span className="h-6 w-1.5 rounded-full bg-[rgb(var(--l))]" />}
		</span>
	);
}

const TEAMS = getTeams().map(({ name, color }) => ({ id: name, name, color, picture: <TeamBadge name={name} color={color} /> }));

/** A favourite who isn't in this season any more stays on the list, so it can be removed. */
const withGone = (items, chosen) => [
	...items,
	...chosen
		.filter((id) => !items.some((item) => item.id === id))
		.map((id) => ({ id, name: id, note: 'Not in this season', color: getTeamColor(id), picture: <Photo code={id} size={44} /> })),
];

function Choices({ title, items, chosen, limit, onChange }) {
	const id = useId();
	const full = chosen.length >= limit;
	return (
		<div className="panel p-5 sm:p-6">
			<div className="flex flex-wrap items-baseline justify-between gap-x-4">
				<h3 id={id} className="text-lg font-semibold">
					{title}
				</h3>
				<p className="text-sm text-text-2" role="status">
					{chosen.length} of {limit} chosen{full && '. Remove one to choose another.'}
				</p>
			</div>
			<div role="group" aria-labelledby={id} className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-2.5 max-[500px]:grid-cols-1">
				{withGone(items, chosen).map((item) => {
					const on = chosen.includes(item.id);
					return (
						<button
							key={item.id}
							type="button"
							aria-pressed={on}
							aria-disabled={(full && !on) || undefined}
							onClick={() => onChange(toggleFavorite(chosen, item.id, limit))}
							style={teamVars(item.color)}
							className={`press flex min-h-16 items-center gap-3 rounded-2xl border px-2.5 text-left transition-ui ${
								on ? 'standing border-[rgb(var(--l)/0.8)]'
								: full ? 'cursor-not-allowed border-white/8 bg-white/3 text-white/70'
								: 'border-white/12 bg-white/5 hover:border-white/35 hover:bg-white/10'
							}`}
						>
							{item.picture}
							<span className="min-w-0 flex-1">
								<span className="block truncate text-[15px] font-semibold">{item.name}</span>
								{item.note && <span className={`block truncate text-[13px] ${on ? 'text-white/90' : 'text-text-2'}`}>{item.note}</span>}
							</span>
							{on && <FaCheck aria-hidden className="mr-1.5 shrink-0 text-sm" />}
						</button>
					);
				})}
			</div>
		</div>
	);
}

/** `favourites` is { status, drivers, teams, error }; see useFavourites. */
export default function Favourites({ favourites, onChange, onRetry }) {
	const { status, drivers, teams, error } = favourites;
	if (status === 'failed') return <Failed what="your favourites" error={error} onRetry={onRetry} />;
	if (status === 'loading') {
		return (
			<Slots label="Loading your favourites" className="space-y-5">
				<Slot className="h-96" />
				<Slot className="h-64" />
			</Slots>
		);
	}
	return (
		<div className="space-y-5">
			<Choices title="Drivers" items={DRIVERS} chosen={drivers} limit={FAVORITE_DRIVER_LIMIT} onChange={(next) => onChange({ drivers: next, teams })} />
			<Choices title="Teams" items={TEAMS} chosen={teams} limit={FAVORITE_TEAM_LIMIT} onChange={(next) => onChange({ drivers, teams: next })} />
		</div>
	);
}
