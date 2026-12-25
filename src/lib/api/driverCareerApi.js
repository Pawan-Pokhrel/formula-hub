import { API_BASE } from './base';

/**
 * Career totals of everyone who entered a season, worked out by the server from every
 * race result. Null if they can't be had, so a page can say so instead of showing zeros.
 * @param {'drivers' | 'constructors'} kind
 */
export async function getCareers(kind, year) {
	try {
		const response = await fetch(
			`${API_BASE}/standings/${kind}/career?year=${year}`,
			{ next: { revalidate: 300 }, signal: AbortSignal.timeout(10_000) }
		);
		if (!response.ok) return null;
		const { data } = await response.json();
		return Array.isArray(data) && data.length ? data : null;
	} catch {
		return null;
	}
}
