import Arrivals from '@/components/ui/Arrivals';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import { Empty, Slot, Slots } from '@/components/ui/State';
import { toRgb } from '@/lib/color';
import { badgeOf, comparisonHref, count, duels, keyOf, placeText, raceStory, seasonStory, shortName, together } from '@/lib/compare/compare';
import { getDriverCardImage } from '@/lib/drivers';
import { getCareers, getComparison } from '@/lib/server/comparison';
import { CURRENT_SEASON, getCarImage } from '@/lib/teams';
import { Suspense } from 'react';
import { CareerBars, CareerPlaces, Panel, PointsLines, RaceFacts, SeasonBars, SharedBars, sidesOf } from './Blocks';
import Controls from './Controls';
import DuelStrip from './DuelStrip';
import SplitPlate from './SplitPlate';

const FIRST_SEASON = 1950;
const YEARS = Array.from({ length: CURRENT_SEASON - FIRST_SEASON + 1 }, (_, i) => CURRENT_SEASON - i);

/** Two arrows meeting: the page's own picture. */
function Meeting() {
	return (
		<svg viewBox="0 0 320 170" className="h-[170px] w-[320px]" fill="currentColor">
			<path d="M0 20h96l52 65-52 65H0l52-65z" />
			<path d="M320 20h-96l-52 65 52 65h96l-52-65z" opacity="0.6" />
		</svg>
	);
}

const Header = () => <PageHeader title="Compare" lead="Two drivers or two teams, side by side: one race, a season or whole careers." motif={<Meeting />} />;

/** Only what the choice lists draw goes to the browser. */
const forList = (row) => ({
	key: keyOf(row),
	name: row.name,
	code: row.code ?? null,
	color: row.color,
	face: row.face ?? false,
	badge: badgeOf(row, !('code' in row)),
	logo: row.logo ?? null,
});

/** The same fight in the other table: two drivers become their teams, two teams their best drivers. */
function acrossTables({ a, b, story, storyB }, isTeam) {
	const other = (row, from) => row &&  (isTeam ? from.drivers.find((driver) => driver.id === row.drivers[0]?.driver_id) : from.teams.find((team) => team.name === row.teamName));
	return [other(a, story), other(b, storyB)].map((row) => (row ? keyOf(row) : ''));
}

const Waiting = ({ className }) => (
	<Slots>
		<Slot className={className} />
	</Slots>
);

/** Titles against titles, or wins when neither has one. */
async function CareerPlate(props) {
	const careers = await getCareers(props.a, props.b, props.choice);
	const field = careers?.some((career) => career.world_championships) ? 'world_championships' : 'career_wins';
	const values = careers?.map((career) => career[field]);
	return <SplitPlate {...props} score={{ values: values ?? ['–', '–'], bar: values, label: field === 'career_wins' ? 'Wins' : 'World titles', note: 'in their whole careers' }} />;
}

export default async function Comparison({ searchParams }) {
	const data = await getComparison(await searchParams);
	const { story, storyB, a, b, choice } = data;
	const { isTeam, career, year, yearB, race } = choice;
	const table = isTeam ? 'teams' : 'drivers';

	const controls = {
		choice: { ...choice, race: undefined },
		years: YEARS,
		races: (story?.rounds ?? []).filter((item) => item.done).map((item) => ({ round: item.round, name: item.race_name })),
		rowsA: (story?.[table] ?? []).map(forList),
		rowsB: (storyB?.[table] ?? []).map(forList),
		asOther: acrossTables(data, isTeam),
		header: <Header />,
	};

	if (!a || !b) {
		// The season without anyone in it, or null when it could not be read.
		const empty = story && storyB ? (a ? yearB : year) : null;
		return (
			<PageShell>
				<Controls
					{...controls}
					plate={
						!empty ?
							<Empty title="The results can’t be reached">Try again in a minute.</Empty>
						:	<Empty title={`Nobody to compare in ${empty} yet`}>The comparison starts with the first race.</Empty>
					}
				/>
			</PageShell>
		);
	}

	const names = [a, b].map((row) => shortName(row, isTeam));
	const sides = sidesOf(a, b, names);
	const colors = sides.map((side) => side.color);
	const list = career ? [] : duels(a.rounds, b.rounds);
	const items = race && [a, b].map((row) => row.rounds.find((item) => item.round === race.round));
	const duel = race && list.find((item) => item.round === race.round);
	const block = { a, b, choice, sides, names };
	const key = comparisonHref(choice);

	const seasonScore =
		race ? { values: items.map(placeText), label: race.race_name, note: isTeam ? `better car, ${year}` : String(year) }
		: together(list).length ?
			{ values: count(list, 'race'), bar: count(list, 'race'), label: 'Finished ahead', note: isTeam ? 'with the better car' : `in ${together(list).length} ${together(list).length === 1 ? 'race' : 'races'} together` }
		:	{ values: ['–', '–'], label: 'Never in the same race', note: String(year) };
	const plate = { a, b, choice, colors };

	return (
		<PageShell lamps={[toRgb(a.color).join(' '), toRgb(b.color).join(' ')]}>
			<Controls
				{...controls}
				ready
				activity={{
					title: `${a.name} v ${b.name}`,
					subtitle: career ? 'Whole careers' : race ? `${race.race_name} ${year}` : `${year} season`,
					image_url: (isTeam ? getCarImage(a.name) : getDriverCardImage(a.code)) ?? null,
					color_hex: a.color,
					reference_url: key,
				}}
				plate={
					<Arrivals>
						{career ?
							<Suspense fallback={<SplitPlate {...plate} score={{ values: ['–', '–'], label: 'World titles', note: 'in their whole careers' }} />}>
								<CareerPlate {...plate} />
							</Suspense>
						:	<SplitPlate {...plate} score={seasonScore} />}
					</Arrivals>
				}
			>
				{career ?
					<div className="mt-10 grid gap-6 xl:grid-cols-2">
						<Panel title="Their careers in numbers">
							<Suspense key={key} fallback={<Waiting className="h-[540px]" />}>
								<CareerBars {...block} />
							</Suspense>
						</Panel>
						<Panel
							title="Place in the championship"
							lead={isTeam ? 'Every season under this name. A year without a place breaks the line.' : 'From each one’s first season, so two eras can be laid over each other.'}
						>
							<Suspense key={key} fallback={<Waiting className="h-[380px]" />}>
								<CareerPlaces {...block} />
							</Suspense>
						</Panel>
					</div>
				:	<>
						<p className="mt-9 max-w-4xl text-xl leading-snug font-semibold text-pretty md:text-[26px]">
							{race ? raceStory(names, duel, items) : seasonStory([a, b], names, list, { over: story.final, year })}
						</p>
						{race && (
							<Panel title={`${race.race_name} ${year}`} className="mt-7">
								<Suspense key={key} fallback={<Waiting className="h-[360px]" />}>
									<RaceFacts {...block} items={items} />
								</Suspense>
							</Panel>
						)}
						<Section
							title={race ? 'The other races' : 'Race by race'}
							lead={`${names[0]} above, ${names[1]} below, and the one who finished ahead lit up. ${race ? 'Open another race, or this one again for the whole season.' : 'Open a race to see it alone.'}`}
						>
							<DuelStrip races={story.rounds} list={list} choice={choice} names={names} colors={colors} />
						</Section>
						{!race && (
							<div className="mt-12 grid gap-6 xl:grid-cols-2">
								<Panel title={`${year} in numbers`} className="xl:row-span-2">
									<Suspense key={key} fallback={<Waiting className="h-[480px]" />}>
										<SeasonBars {...block} />
									</Suspense>
								</Panel>
								<Panel title="Points, round by round">
									<PointsLines {...block} races={story.rounds} />
								</Panel>
								<Panel title="Who was ahead" lead={isTeam ? 'Better car against better car.' : 'Only races they were both in.'}>
									<SharedBars
										sides={sides}
										rows={[
											{ label: 'In the race', score: count(list, 'race') },
											{ label: 'On the grid', score: count(list, 'grid') },
											{ label: 'In points from the weekend', score: count(list, 'points') },
										]}
									/>
								</Panel>
							</div>
						)}
					</>
				}
			</Controls>
		</PageShell>
	);
}
