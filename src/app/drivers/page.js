import DriversView from '@/components/drivers/DriversView';
import { CURRENT_DRIVERS, getDrivers } from '@/lib/drivers';
import { keepLastPage } from '@/lib/server/data';
import { getSeason } from '@/lib/server/story';
import { CURRENT_SEASON, getTeams } from '@/lib/teams';

export const metadata = {
	title: `${CURRENT_SEASON} drivers`,
	description: `Every Formula 1 driver of ${CURRENT_SEASON}: points, results and career. Search by name, number, team or country.`,
};

const fromGrid = ({ slug, code, number, fullName, nationality, teamId, teamName, teamColor }) => ({
	slug, code, number, fullName, nationality, teamKey: teamId, teamName, color: teamColor, position: null, points: null, wins: 0,
});

export default async function DriversPage() {
	const story = await getSeason(CURRENT_SEASON);
	keepLastPage();
	const grid = new Map(CURRENT_DRIVERS.map((driver) => [driver.code, fromGrid(driver)]));
	const known = new Map([...getDrivers(CURRENT_SEASON + 1), ...CURRENT_DRIVERS].map((driver) => [driver.code, driver]));
	const drivers =
		story?.drivers.map((row) => ({
			// A stand-in has no page of their own, but raced, so they are here.
			slug: row.slug,
			code: row.code ?? row.id,
			number: row.number,
			fullName: row.name,
			nationality: known.get(row.code)?.nationality ?? null,
			teamKey: row.teamKey,
			teamName: row.teamName,
			color: row.color,
			position: row.position,
			points: row.points,
			wins: row.wins,
		})) ?? [];
	const listed = new Set(drivers.map((driver) => driver.code));
	const waiting = [...grid.values()].filter((driver) => !listed.has(driver.code));

	const order = story?.teams.map((team) => team.slug) ?? [];
	const teams = getTeams()
		.sort((a, b) => (order.indexOf(a.slug) + 1 || 99) - (order.indexOf(b.slug) + 1 || 99))
		.map((team) => ({ value: team.id, label: team.name }));

	return (
		<DriversView
			year={CURRENT_SEASON}
			drivers={[...drivers, ...waiting]}
			teams={teams}
			final={Boolean(story?.final)}
			hasStandings={drivers.length > 0}
		/>
	);
}
