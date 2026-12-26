import 'server-only';
import { getDriverName } from '@/lib/drivers';
import { teamOrderFrom } from '@/lib/teamOrder';
import { CURRENT_SEASON } from '@/lib/teams';
import { MINUTES, readApi } from './data';

/** What the menu needs on every page: the teams in order, and where the season stands. */
export async function getShellData() {
	const [constructors, drivers, next] = await Promise.all([
		readApi(`/standings/constructors/${CURRENT_SEASON}`),
		readApi(`/standings/drivers/${CURRENT_SEASON}`),
		readApi('/schedule/current/next', { revalidate: 15 * MINUTES }),
	]);
	const leader = drivers?.[0];
	let season = null;
	if (next) season = { kind: 'next', name: next.race_name, date: next.date };
	// No race ahead and points on the board: the leader has become the champion.
	else if (leader?.points > 0) {
		const name = getDriverName(leader.driver_name) ?? leader.driver_name;
		season = { kind: 'over', year: CURRENT_SEASON, champion: name };
	}
	return { teamOrder: teamOrderFrom(constructors), season };
}
