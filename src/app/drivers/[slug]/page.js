import CareerChart from '@/components/drivers/CareerChart';
import DriverHero from '@/components/drivers/DriverHero';
import SeasonStrip from '@/components/drivers/SeasonStrip';
import Button from '@/components/ui/Button';
import PairedBars from '@/components/ui/chart/PairedBars';
import Figures, { Facts } from '@/components/ui/Figures';
import PageShell, { Section } from '@/components/ui/PageShell';
import Roller from '@/components/ui/Roller';
import { Empty } from '@/components/ui/State';
import { onBlack, teamVars, toRgb } from '@/lib/color';
import { CURRENT_DRIVERS, getDriverBySlug } from '@/lib/drivers';
import { headToHead, points } from '@/lib/season';
import { keepLastPage, readApi } from '@/lib/server/data';
import { getDriverSeasons, getSeason } from '@/lib/server/story';
import { byTeamOrder } from '@/lib/teamOrder';
import { CURRENT_SEASON, getTeamColor, getTeamName } from '@/lib/teams';
import { notFound } from 'next/navigation';
import { FaBalanceScale, FaChevronLeft } from 'react-icons/fa';

export const generateStaticParams = () => CURRENT_DRIVERS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }) {
	const driver = getDriverBySlug((await params).slug);
	if (!driver) return { title: 'Off track' };
	return {
		title: driver.fullName,
		description: `${driver.fullName}, number ${driver.number}, ${driver.teamName}: every race of ${CURRENT_SEASON}, the fight with their teammate and their whole career.`,
	};
}

const longDate = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function ageOf(birthDate) {
	const born = new Date(birthDate);
	const now = new Date();
	const hadBirthday = now.getMonth() > born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate());
	return now.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
}

/** Whoever drove the other car most often this season. */
function findTeammate(row, everyone) {
	const mine = new Map(row.rounds.map((item) => [item.round, item.team_id]));
	const shared = (other) => other.rounds.filter((item) => item.team_id && mine.get(item.round) === item.team_id).length;
	return everyone
		.filter((other) => other.id !== row.id && shared(other))
		.sort((a, b) => shared(b) - shared(a))[0];
}

/** Somebody who changed teams during the season is compared only in the races both drove this car. */
function inTheSameCar(row, mate) {
	const other = new Map(mate.rounds.map((item) => [item.round, item]));
	const shared = row.rounds.filter((item) => item.team_id && other.get(item.round)?.team_id === item.team_id);
	const total = (one, rounds) => ({
		...one,
		rounds,
		points: rounds.reduce((sum, item) => sum + (item.points ?? 0), 0),
		wins: rounds.filter((item) => item.finish === 1).length,
		podiums: rounds.filter((item) => item.finish && item.finish <= 3).length,
	});
	const entered = (one) => one.rounds.filter((item) => item.finish_text).length;
	const whole = entered({ rounds: shared }) === Math.max(entered(row), entered(mate));
	return whole ? { row, mate, whole } : { row: total(row, shared), mate: total(mate, shared.map((item) => other.get(item.round))), whole };
}

function Teammates({ row: all, mate: other, year }) {
	const { row, mate, whole } = inTheSameCar(all, other);
	const { races, grid, both } = headToHead(row.rounds, mate.rounds);
	const span = whole ? `in ${year}` : 'in them';
	const last = (name) => name.split(' ').slice(1).join(' ') || name;
	const [ahead, behind] = races;
	const lead = row.points - mate.points;
	const better = ahead > behind ? row : mate;
	const richer = lead > 0 ? row : mate;
	const raced =
		ahead === behind ?
			`They finished ahead of each other equally often in the ${both} races they drove side by side`
		:	`${last(better.name)} finished ahead in ${Math.max(ahead, behind)} of the ${both} races they drove side by side`;
	const score =
		lead === 0 ? 'and they are level on points'
		: ahead !== behind && better === richer ? `and has ${points(Math.abs(lead))} more points ${span}`
		: `and ${last(richer.name)} has ${points(Math.abs(lead))} more points ${span}`;
	const story = `${raced}, ${score}.`;
	return (
		<>
			<p className="mb-6 max-w-3xl text-lg text-pretty text-white/85">{story}</p>
			<PairedBars
				a={{ name: row.name, color: onBlack(row.color) }}
				b={{ name: mate.name, color: '#e8e8ea' }}
				rows={[
					{ label: 'Points', a: row.points, b: mate.points, text: [points(row.points), points(mate.points)] },
					{ label: 'Finished ahead', a: ahead, b: behind },
					{ label: 'Started ahead', a: grid[0], b: grid[1] },
					{ label: 'Wins', a: row.wins, b: mate.wins },
					{ label: 'Podiums', a: row.podiums, b: mate.podiums },
				]}
			/>
		</>
	);
}

export default async function DriverPage({ params }) {
	const driver = getDriverBySlug((await params).slug);
	if (!driver) notFound();

	const [story, standings, careers] = await Promise.all([
		getSeason(CURRENT_SEASON),
		readApi(`/standings/drivers/${CURRENT_SEASON}`),
		readApi(`/standings/drivers/career?year=${CURRENT_SEASON}`),
	]);
	const row = story?.drivers.find((candidate) => candidate.code === driver.code);
	const totals = standings?.find((candidate) => candidate.driver_code === driver.code);
	const career = careers?.find((candidate) => candidate.driver_code === driver.code);
	const seasons = career ? await getDriverSeasons(career.driver_id) : null;
	keepLastPage();
	const mate = row && findTeammate(row, story.drivers);
	const mateDriver = mate && CURRENT_DRIVERS.find((candidate) => candidate.code === mate.code);
	const entered = row?.rounds.some((item) => item.finish_text);

	const order = story?.teams.map((team) => team.teamKey ?? team.id) ?? [];
	const byTeam = byTeamOrder(order);
	const roller = [...CURRENT_DRIVERS]
		.sort((a, b) => byTeam(a.teamId, b.teamId) || a.teamName.localeCompare(b.teamName) || a.number - b.number)
		.map((item) => ({ id: item.slug, label: item.fullName, meta: item.code, color: item.teamColor, href: `/drivers/${item.slug}` }));

	const champion = story?.final && row?.position === 1;
	const times = (count) => (count === 1 ? 'once' : `${count} times`);

	return (
		<PageShell lamps={[toRgb(driver.teamColor).join(' '), '225 6 0']}>
			<div className="mb-5 grid items-center gap-3 md:grid-cols-[auto_minmax(0,1fr)]">
				<Button href="/drivers" look="quiet" className="justify-self-start !px-4">
					<FaChevronLeft aria-hidden className="text-xs text-red-400" /> All drivers
				</Button>
				<Roller items={roller} activeId={driver.slug} label="Drivers" />
			</div>

			<DriverHero
				driver={{ ...driver, color: driver.teamColor, position: row?.position, points: row?.points, wins: row?.wins }}
				gold={champion}
				label={champion ? `${CURRENT_SEASON} world champion` : null}
			>
				<p className="mt-5 max-md:hidden">
					<Button href={`/compare?type=drivers&a=${driver.code}${mateDriver ? `&b=${mateDriver.code}` : ''}&year=${CURRENT_SEASON}`} className="!border-white/60 !bg-black/30 hover:!bg-black/50">
						<FaBalanceScale aria-hidden /> Compare
					</Button>
				</p>
			</DriverHero>
			<Button href={`/compare?type=drivers&a=${driver.code}${mateDriver ? `&b=${mateDriver.code}` : ''}&year=${CURRENT_SEASON}`} className="mt-4 w-full md:!hidden">
				<FaBalanceScale aria-hidden /> Compare
			</Button>

			<Section title={`${CURRENT_SEASON}, race by race`} lead="The big number is the finish. Under it: where they started, and places won or lost. Open a round to see how.">
				{entered ?
					<div style={teamVars(driver.teamColor)}>
						<SeasonStrip year={CURRENT_SEASON} races={story.rounds} rounds={row.rounds} />
						<div className="mt-6">
							<Figures
								className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-8"
								items={[
									['Championship', totals ? `P${totals.position}` : null],
									['Points', points(totals?.points)],
									['Wins', totals?.wins],
									['Podiums', totals?.podiums],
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

			{entered && mate && (
				<Section title={`Against ${mate.name}`} lead="Same team, same car, and only the races in which they were teammates.">
					<div className="panel p-5 md:p-8">
						<Teammates row={row} mate={mate} year={CURRENT_SEASON} />
					</div>
				</Section>
			)}

			<Section title="Career">
				<div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
					<div className="panel p-5 md:p-7">
						<h3 className="mb-4 text-lg font-semibold">Place in the championship</h3>
						{seasons?.length ?
							<CareerChart
								name={driver.fullName}
								seasons={seasons.map((season) => ({
									year: season.year,
									place: season.place,
									team: getTeamName(season.team_name, season.year),
									color: getTeamColor(season.team_name, season.year),
								}))}
							/>
						:	<p className="text-text-2">Career results can’t be reached right now.</p>}
						{seasons?.length === 1 && <p className="mt-3 text-[15px] text-text-2">This is their first season. The line starts with the second one.</p>}
					</div>
					<div className="panel px-5 py-3 md:px-7">
						<Facts
							items={[
								['Born', driver.birthDate && `${longDate(driver.birthDate)}, age ${ageOf(driver.birthDate)}`],
								['Birthplace', driver.placeOfBirth],
								['Nationality', driver.nationality],
								['First race', career && `${career.debut}, ${getTeamName(career.debut_team, career.debut_year)}`],
								['First podium', career && (career.first_podium ?? 'Not yet')],
								['First win', career && (career.first_win ?? 'Not yet')],
								['Best finish', career?.best_finish && `P${career.best_finish}, ${times(career.best_finish_count)}`],
								['Best championship', career?.best_championship && `P${career.best_championship}`],
								['Titles', career?.title_years.length ? career.title_years.join(', ') : null],
							]}
						/>
					</div>
				</div>
				{career && (
					<div className="mt-6">
						<Figures
							className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-8"
							items={[
								['Titles', career.world_championships],
								['Wins', career.career_wins],
								['Podiums', career.career_podiums],
								['Poles', career.career_poles],
								[career.fastest_laps_since ? `Fastest laps since ${career.fastest_laps_since}` : 'Fastest laps', career.career_fastest_laps],
								['Starts', career.career_starts],
								['Points', points(career.career_points)],
								['Seasons', career.seasons],
							]}
						/>
					</div>
				)}
			</Section>
		</PageShell>
	);
}
