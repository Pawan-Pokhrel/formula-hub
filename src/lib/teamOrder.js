import { CURRENT_SEASON, getTeam } from './teams.js';

/** Team ids from first to last in the constructors’ standings. */
export function teamOrderFrom(standings, season = CURRENT_SEASON) {
	return (Array.isArray(standings) ? [...standings] : [])
		.sort((a, b) => a.position - b.position)
		.map((row) => getTeam(row.team_name, season)?.id)
		.filter(Boolean);
}

/** Compares two team ids by championship place. Teams without a place come last. */
export function byTeamOrder(order) {
	const place = (id) => (order.includes(id) ? order.indexOf(id) : order.length);
	return (a, b) => place(a) - place(b);
}
