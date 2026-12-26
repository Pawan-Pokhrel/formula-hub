'use client';

import { useSyncExternalStore } from 'react';

const DAY = 86_400_000;
const never = () => () => {};

/** "Season over. Antonelli champion" or "Bahrain in 12 days". Nothing when we don't know. */
export default function SeasonLine({ season, className = '' }) {
	// The number of days depends on the visitor's clock, so it is filled in by the browser.
	const now = useSyncExternalStore(never, () => Math.floor(Date.now() / DAY) * DAY, () => null);
	if (!season) return null;
	let text = null;
	if (season.kind === 'over') text = `${season.champion.split(' ').at(-1)}, ${season.year} champion`;
	else if (now !== null) {
		const days = Math.round((Math.floor(new Date(season.date) / DAY) * DAY - now) / DAY);
		const name = season.name.replace(/ Grand Prix$/, '');
		if (days >= 0) text = days === 0 ? `${name} is today` : days === 1 ? `${name} is tomorrow` : `${name} in ${days} days`;
	}
	return text && <p className={`text-[13px] whitespace-nowrap text-white/75 ${className}`}>{text}</p>;
}
