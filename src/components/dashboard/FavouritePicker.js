'use client';

import {
	FAVORITE_DRIVER_LIMIT,
	FAVORITE_TEAM_LIMIT,
} from '@/lib/dashboard/preferences';

function Choices({ title, limit, options, chosen, onToggle }) {
	return (
		<fieldset>
			<legend className="mb-2 text-xs font-semibold text-gray-300">
				{title} ({chosen.length} of {limit})
			</legend>
			<div className="flex flex-wrap gap-2">
				{options.map(({ value, label, name }) => {
					const active = chosen.includes(value);
					return (
						<button
							key={value}
							type="button"
							aria-pressed={active}
							aria-label={name}
							title={name}
							onClick={() => onToggle(value)}
							disabled={!active && chosen.length >= limit}
							className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
								active ?
									'border-red-400/60 bg-red-500/20 text-red-100'
								:	'border-white/20 bg-black/35 text-gray-200 hover:border-white/35'
							}`}
						>
							{label}
						</button>
					);
				})}
			</div>
		</fieldset>
	);
}

/** Choose the drivers and teams to follow, without leaving the dashboard. */
export default function FavouritePicker({
	drivers,
	teams,
	favoriteDrivers,
	favoriteTeams,
	onToggleDriver,
	onToggleTeam,
}) {
	return (
		<div className="space-y-4 rounded-2xl border border-white/15 bg-black/45 p-5 backdrop-blur-sm">
			<Choices
				title="Drivers"
				limit={FAVORITE_DRIVER_LIMIT}
				options={drivers
					.filter((row) => row.driver_code)
					.map((row) => ({
						value: row.driver_code,
						label: row.driver_code,
						name: row.driver_name,
					}))}
				chosen={favoriteDrivers}
				onToggle={onToggleDriver}
			/>
			<Choices
				title="Teams"
				limit={FAVORITE_TEAM_LIMIT}
				options={teams.map((row) => ({
					value: row.team_name,
					label: row.team_name,
					name: row.team_name,
				}))}
				chosen={favoriteTeams}
				onToggle={onToggleTeam}
			/>
		</div>
	);
}
