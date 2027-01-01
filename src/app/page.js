import HomeView from '@/components/home/HomeView';
import { CURRENT_DRIVERS } from '@/lib/drivers';
import { points, shortRace } from '@/lib/season';
import { keepLastPage, readApi } from '@/lib/server/data';
import { getNextRace, getRaces, getResult } from '@/lib/server/races';
import { getShellData } from '@/lib/server/season';
import { getSeason } from '@/lib/server/story';
import { teamPlate } from '@/lib/teamPlate';
import { CURRENT_SEASON, getTeams } from '@/lib/teams';
import { raceHref } from '@/lib/nav';
import { canWatch, resultTime } from '@/lib/races/find';

// Without this the layout's own rule names the page /index on some hosts.
export const metadata = { alternates: { canonical: '/' } };

const NEWS_KEPT = 18;

async function getLast() {
	const races = await getRaces(CURRENT_SEASON);
	const race = races?.findLast((one) => one.podium.length);
	return race ? { race, result: await getResult(race.year, race.round) } : null;
}

/** Who the page belongs to: the champion once the season is over, before that the last winner. */
function winnerOf(story, last) {
	if (!story) return null;
	const leader = story.drivers[0];
	if (story.final && leader) {
		return {
			name: leader.name, code: leader.code, team: leader.teamName, color: leader.color, number: leader.number, face: leader.face,
			label: `${CURRENT_SEASON} world champion`, gold: true,
			facts: [`${points(leader.points)} points`, `${leader.wins} ${leader.wins === 1 ? 'win' : 'wins'}`, story.drivers[1] && `${points(leader.points - story.drivers[1].points)} ahead of ${story.drivers[1].name.split(' ').at(-1)}`].filter(Boolean),
			href: leader.slug ? `/drivers/${leader.slug}` : undefined,
		};
	}
	const [first, second] = last?.race.podium ?? [];
	const row = first && story.drivers.find((driver) => driver.code === first.code);
	if (!row) return null;
	return {
		name: row.name, code: row.code, team: first.team, color: first.color, number: row.number, face: row.face,
		label: `Won the ${last.race.race_name}`, gold: false,
		facts: [second && `${resultTime(second)} ahead of ${second.name.split(' ').at(-1)}`, `${points(row.points)} points`].filter(Boolean),
		href: canWatch(last.race) ? raceHref(last.race.year, last.race.round, 'replay') : `/races?season=${last.race.year}`,
	};
}

/** Only what the chart draws goes to the browser. */
const line = (row) => ({ id: row.id, code: row.code, name: row.name, color: row.color, total: row.points, points: row.rounds.filter((item) => item.total !== null).map((item) => [item.round, item.total]) });

export default async function HomePage() {
	const [story, last, next, { season: state }, news] = await Promise.all([
		getSeason(CURRENT_SEASON),
		getLast(),
		getNextRace(),
		getShellData(),
		readApi(`/schedule/news/latest?limit=${NEWS_KEPT}`, { extra: true }),
	]);
	keepLastPage();
	const standing = new Map(story?.drivers.map((row) => [row.code, row]));
	return (
		<HomeView
			winner={winnerOf(story, last)}
			season={story && { year: CURRENT_SEASON, rounds: story.rounds.map(({ round, race_name }) => ({ round, race_name: shortRace(race_name) })), drivers: story.drivers.map(line), teams: story.teams.map(line) }}
			last={last}
			next={next}
			over={state?.kind === 'over' ? state : null}
			news={news}
			plates={{
				drivers: CURRENT_DRIVERS.map(({ slug, code, number, fullName, nationality, teamName, teamColor }) => {
					const row = standing.get(code);
					return { slug, code, number, fullName, nationality, teamName, color: teamColor, position: row?.position ?? null, points: row?.points ?? null };
				}),
				teams: getTeams().map((team) => teamPlate(team, story)),
			}}
		/>
	);
}
