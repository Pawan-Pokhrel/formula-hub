import DriverCard from '@/components/drivers/DriverCard';
import { HistoryPlaces, SeasonPlaces } from '@/components/teams/PlaceCharts';
import PointsSplit from '@/components/teams/PointsSplit';
import TeamHero from '@/components/teams/TeamHero';
import TeamStrip from '@/components/teams/TeamStrip';
import Arrivals from '@/components/ui/Arrivals';
import Button from '@/components/ui/Button';
import Figures, { Facts } from '@/components/ui/Figures';
import PageShell, { Section } from '@/components/ui/PageShell';
import Roller from '@/components/ui/Roller';
import { Empty } from '@/components/ui/State';
import { onBlack, teamVars, toRgb } from '@/lib/color';
import { CURRENT_DRIVERS } from '@/lib/drivers';
import { forTeam, points, yearSpans } from '@/lib/season';
import { keepLastPage, readApi } from '@/lib/server/data';
import { getSeason, getTeamSeasons } from '@/lib/server/story';
import { teamPlate } from '@/lib/teamPlate';
import { CURRENT_SEASON, getTeam, getTeamBySlug, getTeamLogoPath, getTeams } from '@/lib/teams';
import { notFound } from 'next/navigation';
import { FaBalanceScale, FaChevronLeft } from 'react-icons/fa';

const HOME = {
	alpine: 'Enstone, United Kingdom',
	aston_martin: 'Silverstone, United Kingdom',
	audi: 'Hinwil, Switzerland',
	cadillac: 'United States',
	ferrari: 'Maranello, Italy',
	haas: 'Kannapolis, United States',
	mclaren: 'Woking, United Kingdom',
	mercedes: 'Brackley, United Kingdom',
	rb: 'Faenza, Italy',
	red_bull: 'Milton Keynes, United Kingdom',
	williams: 'Grove, United Kingdom',
};

export const generateStaticParams = () => getTeams().map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }) {
	const team = getTeamBySlug((await params).slug);
	if (!team) return { title: 'Off track' };
	return {
		title: team.name,
		description: `${team.name} in ${CURRENT_SEASON}: points from every round, who scored them, and every championship since the first.`,
	};
}

export default async function TeamPage({ params }) {
	const team = getTeamBySlug((await params).slug);
	if (!team) notFound();

	const [story, compared, careers, driverCareers, seasons] = await Promise.all([
		getSeason(CURRENT_SEASON),
		readApi(`/standings/constructors/compare?year=${CURRENT_SEASON}&left=${encodeURIComponent(team.name)}`),
		readApi(`/standings/constructors/career?year=${CURRENT_SEASON}`),
		readApi(`/standings/drivers/career?year=${CURRENT_SEASON}`),
		getTeamSeasons(team.id),
	]);
	keepLastPage();
	const plate = teamPlate(team, story);
	const row = story?.teams.find((candidate) => candidate.slug === team.slug);
	const totals = compared?.constructors?.find((item) => getTeam(item.team_name)?.id === team.id);
	const career = careers?.find((item) => getTeam(item.constructor_id)?.id === team.id);
	const raced = row?.rounds.length > 0;
	const names = Object.fromEntries((story?.rounds ?? []).map((race) => [race.round, race.race_name]));
	const places = (story?.teams ?? [])
		.filter((item) => item.slug)
		.map((item) => ({ slug: item.slug, name: item.name, color: onBlack(item.color), places: item.rounds.filter((round) => round.place).map((round) => ({ x: round.round, y: round.place })) }));
	const moving = places.find((item) => item.slug === team.slug)?.places.length > 1;
	const most = Math.max(1, ...(story?.teams ?? []).flatMap((item) => item.rounds.map((round) => round.points ?? 0)));

	const pair = plate.pair.map(({ code }) => {
		const driver = CURRENT_DRIVERS.find((item) => item.code === code);
		const result = story?.drivers.find((item) => item.code === code);
		return { ...driver, color: driver.teamColor, position: result?.position, points: result?.points };
	});
	const pairCareers = pair.map((driver) => driverCareers?.find((item) => item.driver_code === driver.code));
	const together = (field) => (pairCareers.every(Boolean) ? points(pairCareers.reduce((sum, item) => sum + item[field], 0)) : null);

	const roller = getTeams()
		.map((item) => teamPlate(item, story))
		.sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
		.map((item) => ({ id: item.slug, href: `/teams/${item.slug}`, label: item.name, color: item.color, logo: getTeamLogoPath(item.name) }));

	return (
		<PageShell lamps={[toRgb(team.color).join(' '), '225 6 0']}>
			<div className="mb-5 grid items-center gap-3 md:grid-cols-[auto_minmax(0,1fr)]">
				<Button href="/teams" look="quiet" className="justify-self-start !px-4">
					<FaChevronLeft aria-hidden className="text-xs text-red-400" /> All teams
				</Button>
				<Roller items={roller} activeId={team.slug} label="Teams" />
			</div>

			<Arrivals>
				<TeamHero team={plate} label={story?.final && row?.position === 1 ? `${CURRENT_SEASON} constructors’ champions` : null} />
			</Arrivals>

			<Section title={`${CURRENT_SEASON}, race by race`} lead="Points from both cars, sprints included. A gold round is one they won. Open a round to see how.">
				{raced ?
					<div style={teamVars(team.color)}>
						<TeamStrip year={CURRENT_SEASON} races={story.rounds} rounds={row.rounds} most={most} />
						<div className="mt-6">
							<Figures
								className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-8"
								items={[
									['Championship', `P${row.position}`],
									['Points', points(row.points)],
									['Wins', row.wins],
									['Podiums', row.podiums],
									['Poles', totals?.poles],
									['Top tens', totals?.top10_finishes],
									['Average finish', totals?.avg_finish?.toFixed(1)],
									['Retirements', totals?.dnf_count],
								]}
							/>
						</div>
					</div>
				: story ?
					<Empty title={`No race in ${CURRENT_SEASON} yet`}>The season appears here after the first round.</Empty>
				:	<Empty title="This season’s results can’t be reached">Try again in a minute.</Empty>}
			</Section>

			{raced && (
				<div className="mt-12 grid gap-6 xl:grid-cols-2">
					<section className="panel p-5 md:p-7">
						<h2 className="text-xl font-bold md:text-2xl">Who scored the points</h2>
						<p className="mt-1.5 mb-6 text-[15px] text-text-2">Everyone who raced for {team.name} this season.</p>
						<PointsSplit
							color={team.color}
							total={row.points}
							drivers={row.drivers.map((driver) => ({
								...driver,
								...forTeam(story.drivers.find((item) => item.driver_id === driver.driver_id), row.constructor_id),
								slug: CURRENT_DRIVERS.find((item) => item.code === driver.driver_code)?.slug,
							}))}
						/>
					</section>
					{moving && (
						<section className="panel p-5 md:p-7">
							<h2 className="text-xl font-bold md:text-2xl">Place through the season</h2>
							<p className="mt-1.5 mb-6 text-[15px] text-text-2">{team.name} in bold, the others behind.</p>
							<SeasonPlaces teams={places} slug={team.slug} races={names} year={CURRENT_SEASON} />
						</section>
					)}
				</div>
			)}

			<Section
				title="The drivers"
				actions={
					<Button href={`/compare?type=drivers&a=${pair[0].code}&b=${pair[1]?.code ?? ''}&year=${CURRENT_SEASON}`}>
						<FaBalanceScale aria-hidden /> Compare them
					</Button>
				}
			>
				<Arrivals className="grid grid-cols-2 gap-3.5 sm:gap-6">
					{pair.map((driver) => (
						<DriverCard key={driver.slug} driver={driver} as="h3" />
					))}
				</Arrivals>
				<p className="mt-7 mb-3 text-[15px] text-text-2">Their careers added together:</p>
				<Figures
					items={[
						['Titles', together('world_championships')],
						['Wins', together('career_wins')],
						['Podiums', together('career_podiums')],
						['Points', together('career_points')],
					]}
				/>
			</Section>

			<Section title="History" lead={`Results count under the ${team.name} name only, not under names the team used before.`}>
				<div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
					<div className="panel p-5 md:p-7">
						<h3 className="mb-4 text-lg font-semibold">Place in the championship</h3>
						{seasons?.filter((season) => season.place).length > 1 ?
							<HistoryPlaces seasons={seasons} name={team.name} color={onBlack(team.color)} />
						:	<p className="text-text-2">{seasons ? `${CURRENT_SEASON} is their first season. The line starts with the second one.` : 'The history can’t be reached right now.'}</p>}
					</div>
					<div className="panel px-5 py-3 md:px-7">
						<Facts
							items={[
								['Home', HOME[team.id]],
								['First race', career?.debut],
								['Seasons', career?.seasons],
								['Titles', career && (career.world_championships ? `${career.world_championships}: ${yearSpans(career.title_years)}` : 'None yet')],
								['Wins', career && points(career.career_wins)],
								career?.first_win ?
									['First win', career.first_win]
								:	['Best finish', career?.best_finish && `P${career.best_finish}, ${career.best_finish_count === 1 ? 'once' : `${career.best_finish_count} times`}`],
								['Podiums', career && points(career.career_podiums)],
								['Poles', career && points(career.career_poles)],
							]}
						/>
					</div>
				</div>
			</Section>
		</PageShell>
	);
}
