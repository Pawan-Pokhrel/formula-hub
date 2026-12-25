import RacesView from '@/components/races/RacesView';
import { getNextRace, getRaces } from '@/lib/server/races';
import { getShellData } from '@/lib/server/season';
import { CURRENT_SEASON } from '@/lib/teams';

const FIRST_SEASON = 1950;
/** Where a first visit opens: every race of it is ready to watch. */
const READY_SEASON = 2021;

export const metadata = {
	title: 'Races',
	description: 'Every Formula 1 race since 1950: dates, winners and podiums, and which ones you can watch again from any second.',
};

export default async function RacesPage({ searchParams }) {
	const wanted = Number((await searchParams).season);
	const year = Number.isInteger(wanted) && wanted >= FIRST_SEASON && wanted <= CURRENT_SEASON ? wanted : READY_SEASON;
	const [races, next, { season }] = await Promise.all([getRaces(year), getNextRace(), getShellData()]);
	return (
		<RacesView
			year={year}
			years={Array.from({ length: CURRENT_SEASON - FIRST_SEASON + 1 }, (_, i) => CURRENT_SEASON - i)}
			races={races}
			next={next}
			over={season?.kind === 'over' ? season : null}
		/>
	);
}
