import GapLanes from '@/components/teams/GapLanes';
import TeamCard from '@/components/teams/TeamCard';
import Arrivals from '@/components/ui/Arrivals';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import { toRgb } from '@/lib/color';
import { keepLastPage } from '@/lib/server/data';
import { getSeason } from '@/lib/server/story';
import { teamPlate } from '@/lib/teamPlate';
import { CURRENT_SEASON, getTeams } from '@/lib/teams';

export const metadata = {
	title: `${CURRENT_SEASON} teams`,
	description: `Every Formula 1 team of ${CURRENT_SEASON}: car, drivers, points and the gap to the leader.`,
};

export const revalidate = 300;

export default async function TeamsPage() {
	const story = await getSeason(CURRENT_SEASON);
	keepLastPage();
	const teams = getTeams()
		.map((team) => teamPlate(team, story))
		.sort((a, b) => (a.position ?? 99) - (b.position ?? 99));
	const leader = teams[0].position === 1 ? teams[0] : null;
	const lamp = toRgb(teams[0].color).join(' ');

	return (
		<PageShell lamps={[lamp, '225 6 0']}>
			<PageHeader
				title={`Teams of ${CURRENT_SEASON}`}
				lead={leader ? 'Every team in championship order. Pick one for its season round by round, its drivers and its history.' : 'Every team, by name. Championship places will appear when the results can be reached.'}
				motif={
					<span className="mt-14 mr-2 grid justify-items-end gap-3 max-lg:hidden">
						<span className="chevrons block h-4 w-[460px]" />
						<span className="chevrons block h-4 w-[340px]" />
						<span className="chevrons block h-4 w-[220px]" />
					</span>
				}
			/>
			<Arrivals className="grid gap-5 lg:grid-cols-2 lg:gap-6">
				{teams.map((team) =>
					team === leader ?
						<div key={team.slug} className="lg:col-span-2">
							<TeamCard team={team} hero gold={story.final} label={story.final ? `${CURRENT_SEASON} constructors’ champions` : 'Leading the championship'} />
						</div>
					:	<TeamCard key={team.slug} team={team} />
				)}
			</Arrivals>
			{leader?.points > 0 && (
				<Section title={`The gap to ${leader.name}`} lead="Every car stands where its points have taken it.">
					<GapLanes teams={teams.filter((team) => team.position)} />
				</Section>
			)}
		</PageShell>
	);
}
