'use client';

import LineChart from '@/components/ui/chart/LineChart';
import { onBlack } from '@/lib/color';
import { withGaps, yearSpans } from '@/lib/season';

/**
 * Final championship place, season by season. Each stretch wears the colour of the team, and the
 * teams are named under it. `seasons` are { year, place, color, team }.
 */
export default function CareerChart({ seasons, name }) {
	const placed = seasons.filter((season) => season.place);
	const teams = [];
	for (const season of seasons) {
		const known = teams.find((team) => team.name === season.team);
		if (known) known.years.push(season.year);
		else teams.push({ name: season.team, color: season.color, years: [season.year] });
	}
	const lowest = Math.max(...placed.map((season) => season.place), 5);
	const best = placed.reduce((a, b) => (b.place < a.place ? b : a), placed[0]);
	return (
		<>
			{placed.length > 1 && (
				<LineChart
					flip
					height={300}
					labelWidth={20}
					yDomain={[1, lowest]}
					yLabel={(place) => `P${place}`}
					xTitle={(year) => `${year}, ${seasons.find((season) => season.year === year)?.team ?? 'not racing'}`}
					summary={`${name}'s final place in the championship, from ${placed[0].year} to ${placed.at(-1).year}. Best: P${best.place} in ${best.year}.`}
					series={[
						{
							id: 'place',
							name: 'Championship',
							color: onBlack(placed.at(-1).color),
							dots: placed.length > 30 ? 'small' : 'large',
							points: withGaps(seasons).map((season) => ({ x: season.year, y: season.place, color: season.color && onBlack(season.color) })),
						},
					]}
				/>
			)}
			<ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
				{teams.map((team) => (
					<li key={team.name} className="flex items-center gap-2">
						<span aria-hidden className="h-3 w-3 rounded-full" style={{ background: team.color }} />
						<span className="font-semibold">{team.name}</span> <span className="text-text-2 tabular-nums">{yearSpans(team.years)}</span>
					</li>
				))}
			</ul>
		</>
	);
}
