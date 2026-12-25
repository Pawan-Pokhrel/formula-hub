import { CURRENT_DRIVERS } from '@/lib/drivers';
import { raceHref } from '@/lib/nav';
import { WALL_IDS } from '@/lib/race/yourCalls';
import { MINUTES, readApi } from '@/lib/server/data';
import { absolute } from '@/lib/site';
import { CURRENT_SEASON, getTeams } from '@/lib/teams';

export const revalidate = 86400;

const FIRST_SEASON = 1950;
const FIRST_RACES = 2018;
const PAGES = ['/', '/races', '/standings', '/drivers', '/teams', '/compare', '/models', ...WALL_IDS.map((id) => `/your-call/${id}`), '/privacy', '/terms', '/sources'];
const VIEWS = ['replay', 'laps', 'strategy', 'forecast'];

const years = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => to - i);

/** Every page worth finding. A race's own views are listed once its replay exists. */
export default async function sitemap() {
	const seasons = await Promise.all(years(FIRST_RACES, CURRENT_SEASON).map((year) => readApi(`/races/${year}`, { revalidate: 60 * MINUTES })));
	const races = seasons
		.flatMap((list) => list ?? [])
		.filter((race) => new Date(race.date) < new Date())
		.flatMap(({ year, round, state }) => [raceHref(year, round), ...(['ready', 'estimated'].includes(state) ? VIEWS.map((view) => raceHref(year, round, view)) : [])]);
	return [
		...PAGES,
		...CURRENT_DRIVERS.map(({ slug }) => `/drivers/${slug}`),
		...getTeams().map(({ slug }) => `/teams/${slug}`),
		...races,
		...years(FIRST_SEASON, CURRENT_SEASON - 1).map((year) => `/standings?season=${year}`),
	].map((path) => ({ url: absolute(path) }));
}
