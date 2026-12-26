import 'server-only';
import { CURRENT_DRIVERS, getDriverName, getDrivers } from '@/lib/drivers';
import { CURRENT_SEASON, getTeam, getTeamColor, getTeamLogoPath, getTeamName, getTeams } from '@/lib/teams';
import { MINUTES, readApi } from './data';

const DAY = 24 * 60 * MINUTES;

/** Anything about a season that is over changes only when we correct it. */
export const keepFor = (year) => ({ revalidate: year < CURRENT_SEASON ? DAY : 5 * MINUTES });

/**
 * A season by round, in our own names and colours. `faces` says whether our photo shows the
 * right team: the photos are from 2026, so in 2021 Hamilton gets his code, not a red suit.
 */
export async function getSeason(year) {
	const story = await readApi(`/standings/season/${year}`, keepFor(year));
	if (!story) return null;
	const now = new Map(CURRENT_DRIVERS.map((driver) => [driver.code, driver]));
	const numbers = new Map(getDrivers(year).map((driver) => [driver.code, driver.number]));
	return {
		...story,
		drivers: story.drivers.map((row) => {
			const current = row.driver_code ? now.get(row.driver_code) : null;
			const team = getTeam(row.team_name, year);
			return {
				...row,
				id: row.driver_id,
				code: row.driver_code,
				name: getDriverName(row.driver_name),
				number: numbers.get(row.driver_code) ?? null,
				teamKey: team?.id ?? row.team_id,
				teamName: getTeamName(row.team_name, year),
				color: getTeamColor(row.team_name, year),
				slug: current?.slug ?? null,
				face: Boolean(current && current.teamId === team?.id),
			};
		}),
		teams: story.teams.map((row) => {
			const team = getTeam(row.team_name, year);
			const today = getTeams().find((candidate) => candidate.id === team?.id);
			return {
				...row,
				id: row.constructor_id,
				name: getTeamName(row.team_name, year),
				color: getTeamColor(row.team_name, year),
				logo: getTeamLogoPath(row.team_name),
				slug: today?.slug ?? null,
				drivers: row.drivers.map((driver) => ({ ...driver, name: getDriverName(driver.driver_name) })),
			};
		}),
	};
}

export const getDriverSeasons = (id) => readApi(`/standings/drivers/${id}/seasons`);
export const getTeamSeasons = (id) => readApi(`/standings/constructors/${id}/seasons`);
