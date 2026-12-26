import StandingsView from '@/components/standings/StandingsView';
import { getSeason } from '@/lib/server/story';
import { CURRENT_SEASON } from '@/lib/teams';
import { redirect } from 'next/navigation';

const FIRST_SEASON = 1950;

const seasonOf = ({ season }) => {
	const year = Number(season);
	return Number.isInteger(year) && year >= FIRST_SEASON && year <= CURRENT_SEASON ? year : CURRENT_SEASON;
};

export async function generateMetadata({ searchParams }) {
	const year = seasonOf(await searchParams);
	return {
		title: `${year} standings`,
		description: `The ${year} Formula 1 championship for drivers and teams, after every round.`,
		alternates: { canonical: year === CURRENT_SEASON ? '/standings' : `/standings?season=${year}` },
	};
}

/** Only what the table draws goes to the browser. */
const pick = (row, keys) => Object.fromEntries(keys.map((key) => [key, row[key]]));
const forTable = (row) => ({
	...pick(row, ['id', 'code', 'name', 'number', 'teamName', 'color', 'slug', 'face', 'logo', 'position', 'points', 'wins']),
	rounds: row.rounds.map((item) =>
		pick(item, 'finishes' in item ? ['round', 'finishes', 'points', 'total', 'place'] : ['round', 'finish', 'finish_text', 'points', 'total', 'place'])
	),
});

export default async function StandingsPage({ searchParams }) {
	const query = await searchParams;
	const year = seasonOf(query);
	if (query.season && String(year) !== query.season) redirect('/standings');
	const story = await getSeason(year);
	return (
		<StandingsView
			key={year}
			year={year}
			years={Array.from({ length: CURRENT_SEASON - FIRST_SEASON + 1 }, (_, i) => CURRENT_SEASON - i)}
			start={{ table: query.table === 'teams' ? 'teams' : 'drivers', round: Number(query.round) || null }}
			story={
				story && {
					final: story.final,
					counted: story.results_that_count,
					rounds: story.rounds,
					drivers: story.drivers.map(forTable),
					teams: story.teams.map(forTable),
				}
			}
		/>
	);
}
