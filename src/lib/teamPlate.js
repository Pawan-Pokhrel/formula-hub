import { CURRENT_DRIVERS } from './drivers.js';
import { getCarImage, getTeamLogoPath } from './teams.js';

/** One of today's teams with its picture, its two drivers and its place this season. */
export function teamPlate(team, story) {
	const row = story?.teams.find((candidate) => candidate.slug === team.slug);
	const scored = (code) => row?.drivers.find((driver) => driver.driver_code === code)?.points ?? 0;
	return {
		slug: team.slug,
		name: team.name,
		color: team.color,
		car: getCarImage(team.id),
		logo: getTeamLogoPath(team.id),
		pair: CURRENT_DRIVERS.filter((driver) => driver.teamId === team.id)
			.map(({ code, fullName }) => ({ code, fullName }))
			.sort((a, b) => scored(b.code) - scored(a.code)),
		position: row?.position ?? null,
		points: row?.points ?? null,
		wins: row?.wins ?? null,
	};
}
