import RaceBar from '@/components/race/RaceBar';
import { RaceProvider } from '@/components/race/RaceProvider';
import { replayUrl, versionUrl } from '@/lib/race/load';
import { MINUTES, readApi } from '@/lib/server/data';
import { CURRENT_SEASON } from '@/lib/teams';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';

const FIRST_SEASON = 1950;
const MOST_ROUNDS = 30;
// Every address that is let through is kept as a page, so "04", 9999 and the like end here.
const between = (text, low, high) => /^[1-9]\d{0,3}$/.test(text) && Number(text) >= low && Number(text) <= high;

/** The race from the season's list. Its row is null when the list can't be read; no such race gives null. */
async function findRace(params) {
	const { year, round } = await params;
	if (!between(year, FIRST_SEASON, CURRENT_SEASON + 1) || !between(round, 1, MOST_ROUNDS)) return null;
	const races = await readApi(`/races/${year}`, { revalidate: MINUTES });
	const row = races?.find((race) => race.round === Number(round));
	if (races && !row) return null;
	return { year: Number(year), round: Number(round), row: row ?? null };
}

// No race is made ahead of time; each is kept after its first visit.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }) {
	const found = await findRace(params);
	if (!found) return { title: { default: 'Off track', template: 'Off track | FormulaHub' } };
	const { year, round, row } = found;
	const name = row ? `${row.race_name} ${year}` : `Race ${round}, ${year}`;
	return {
		title: { default: name, template: `%s, ${name} | FormulaHub` },
		description: `Replay the ${name}: the order second by second, battles, lap times, pit strategy and predictions.`,
	};
}

export default async function RaceLayout({ params, children }) {
	const found = await findRace(params);
	if (!found) notFound();
	const { year, round, row } = found;
	// The race starts loading with the page, not after its scripts have run.
	if (['ready', 'estimated'].includes(row?.state)) {
		const early = { as: 'fetch', crossOrigin: 'anonymous' };
		preload(replayUrl(year, round), early);
		if (row.version) preload(versionUrl(year, round, row.version, '0.bin'), early);
	}
	return (
		<RaceProvider key={`${year}-${round}`} year={year} round={round} row={row}>
			<div className="race-view flex min-h-dvh flex-col">
				<RaceBar />
				{children}
			</div>
		</RaceProvider>
	);
}
