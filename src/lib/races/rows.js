/** Rows of the API in our own names and colours, on the server and in the browser. */
import { getDriverName } from '../drivers.js';
import { getTeamColor, getTeamName } from '../teams.js';

export const person = (year) => (row) => ({
	position: row.position,
	code: row.driver_code,
	name: getDriverName(row.driver_name),
	team: getTeamName(row.team_name, year),
	color: getTeamColor(row.team_name, year),
	time: row.time,
});

export const raceRows = (rows, year) => rows.map((race) => ({ ...race, podium: race.podium.map(person(year)) }));
