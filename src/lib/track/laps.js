/**
 * Laps on the race clock. `lapStarts[n]` is when the leader finished lap n, which is
 * also when lap n + 1 began; `lapStarts[0]` is the start of the race.
 */

/** The last lap the leader has completed; 0 on the grid and on lap 1. */
export function lastCompletedLap(lapStarts, timeSec) {
	let lo = 0;
	let hi = (lapStarts?.length || 1) - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (lapStarts[mid] <= timeSec) lo = mid;
		else hi = mid - 1;
	}
	return lo;
}

/** The lap the leader is on: 1 from the start, and the last lap once the race is over. */
export function currentLap(lapStarts, timeSec) {
	if (!lapStarts?.length) return 0;
	return Math.max(1, Math.min(lastCompletedLap(lapStarts, timeSec) + 1, lapStarts.length - 1));
}

/** The first whole second of a lap. The board has one row a second, so round up. */
export function lapStartSecond(lapStarts, lap) {
	return Math.ceil(Number(lapStarts?.[lap - 1]) || 0);
}

/** The lap one car is on, from the laps it has covered (a lapped car is behind the leader). */
export function carLap(entry, leaderLap) {
	const covered = Number(entry?.progressLaps);
	return Number.isFinite(covered) ? Math.min(Math.floor(covered) + 1, leaderLap) : leaderLap;
}
