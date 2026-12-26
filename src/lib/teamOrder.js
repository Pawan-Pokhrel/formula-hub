import { API_BASE } from './api/base.js';
import { CURRENT_SEASON, getTeam } from './teams.js';

/** Team ids from first to last in the real constructors' standings. Empty if they can't be had. */
export async function fetchTeamOrder(season = CURRENT_SEASON) {
	try {
		const response = await fetch(
			`${API_BASE}/standings/constructors/${season}`,
			{ next: { revalidate: 300 }, signal: AbortSignal.timeout(10_000) }
		);
		if (!response.ok) return [];
		const { data } = await response.json();
		return teamOrderFrom(data, season);
	} catch {
		return [];
	}
}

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
