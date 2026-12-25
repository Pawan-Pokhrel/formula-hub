'use client';

import LineChart from '@/components/ui/chart/LineChart';
import { withGaps } from '@/lib/season';

const place = (value) => `P${value}`;

/** This team's place after every round, among all the others. */
export function SeasonPlaces({ teams, slug, races, year }) {
	const team = teams.find((item) => item.slug === slug);
	const last = team.places.at(-1);
	return (
		<LineChart
			flip
			height={320}
			yDomain={[1, teams.length]}
			yLabel={place}
			labelWidth={16}
			xTitle={(round) => races[round]}
			summary={`${team.name}'s place in the ${year} championship after every round. P${team.places[0].y} after the first, P${last.y} after round ${last.x}.`}
			series={[team, ...teams.filter((item) => item !== team)].map((item) => ({
				id: item.slug,
				name: item.name,
				color: item.color,
				quiet: item !== team,
				points: item.places,
			}))}
		/>
	);
}

/** Final place, season after season. */
export function HistoryPlaces({ seasons, name, color }) {
	const placed = seasons.filter((season) => season.place);
	const best = Math.min(...placed.map((season) => season.place));
	return (
		<LineChart
			flip
			height={320}
			yDomain={[1, Math.max(5, ...placed.map((season) => season.place))]}
			yLabel={place}
			labelWidth={20}
			summary={`${name}'s final place in the teams' championship, from ${placed[0].year} to ${placed.at(-1).year}. Best: P${best}.`}
			series={[{ id: 'place', name, color, dots: placed.length > 30 ? 'small' : 'large', points: withGaps(seasons).map((season) => ({ x: season.year, y: season.place })) }]}
		/>
	);
}
