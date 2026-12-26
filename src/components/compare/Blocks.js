import Button from '@/components/ui/Button';
import PairedBars from '@/components/ui/chart/PairedBars';
import { onBlack } from '@/lib/color';
import { careerStory, placeText, raceGap, rate } from '@/lib/compare/compare';
import { raceHref } from '@/lib/nav';
import { points, withGaps } from '@/lib/season';
import { getCareers, getRaceResult, getSeasonCounts, racePage } from '@/lib/server/comparison';
import { getDriverSeasons, getTeamSeasons } from '@/lib/server/story';
import { getTeamName } from '@/lib/teams';
import { FaStopwatch } from 'react-icons/fa';
import Lines from './Lines';

const Unknown = ({ children }) => <p className="mt-5 text-[15px] text-text-2">{children}</p>;
const Wide = (props) => <PairedBars valueClass="w-12 md:w-16" {...props} />;

export function Panel({ title, lead, className = '', children }) {
	return (
		<section className={`panel p-4 sm:p-5 md:p-7 ${className}`}>
			<h2 className="text-xl font-bold md:text-2xl">{title}</h2>
			{lead && <p className="mt-1.5 text-[15px] text-pretty text-text-2">{lead}</p>}
			<div className="mt-6">{children}</div>
		</section>
	);
}

/** The season in paired bars. Without the extra counts, what the results alone can say. */
export async function SeasonBars({ a, b, choice, sides }) {
	const counts = await getSeasonCounts(a, b, choice);
	const [x, y] = counts ?? [];
	const row = (label, field, more) => ({ label, a: x?.[field], b: y?.[field], ...more });
	const share = (label, field) => {
		const [one, two] = [x, y].map((side) => rate(side?.[field], side?.races_entered));
		return { label, a: one.value, b: two.value, text: [one.text, two.text] };
	};
	const rows = [
		{ label: 'Points', a: a.points, b: b.points, text: [points(a.points), points(b.points)] },
		{ label: 'Wins', a: a.wins, b: b.wins },
		{ label: 'Podiums', a: a.podiums, b: b.podiums },
		...(counts ?
			[
				row('Poles', 'poles'),
				row('Top tens', 'top10_finishes'),
				share('Races won', 'wins'),
				share('Races on the podium', 'podiums'),
				row('Average finish', 'avg_finish', { lowWins: true, text: [x?.avg_finish?.toFixed(1), y?.avg_finish?.toFixed(1)] }),
				row('Retirements', 'dnf_count', { lowWins: true }),
			]
		:	[]),
	];
	return (
		<>
			<Wide a={sides[0]} b={sides[1]} rows={rows} className="xl:h-[500px]" />
			{counts ?
				<Unknown>
					The better side is bright: for average finish and retirements that is the lower one.
					{choice.isTeam && ' Both cars count, so a team can have two results in one race.'}
				</Unknown>
			:	<Unknown>Poles, average finish and retirements can’t be reached right now.</Unknown>}
		</>
	);
}

/** Points after every round, as two lines. */
export function PointsLines({ a, b, choice, sides, races }) {
	const known = [a, b].every((row) => row.rounds.some((item) => item.total !== null));
	if (!known) return <p className="text-[15px] text-text-2">The {choice.year} points can’t be rebuilt round by round, because of an old scoring rule or a penalty. The totals are right.</p>;
	const names = Object.fromEntries(races.map((race) => [race.round, race.race_name]));
	return (
		<Lines
			height={320}
			labelWidth={110}
			titles={names}
			summary={`Points after each round of ${choice.year}: ${a.name} ${points(a.points)}, ${b.name} ${points(b.points)}.`}
			series={[a, b].map((row, i) => ({
				id: row.id,
				label: sides[i].name,
				name: row.name,
				color: sides[i].color,
				dashed: i === 1 && sides[1].dashed,
				points: races.filter((race) => race.done).map((race) => ({ x: race.round, y: row.rounds.find((item) => item.round === race.round)?.total ?? null })),
			}))}
		/>
	);
}

/** Who was ahead, as one bar shared between the two. */
export function SharedBars({ rows, sides }) {
	return (
		<ul className="space-y-6">
			{rows.map(({ label, score: [a, b] }) => (
				<li key={label}>
					<p className="flex items-baseline justify-between gap-3">
						<span className="text-2xl font-black tabular-nums" style={{ color: sides[0].color }}>
							{a}
							<span className="sr-only"> for {sides[0].name}</span>
						</span>
						<span className="text-center text-[15px] font-semibold">{label}</span>
						<span className="text-2xl font-black tabular-nums" style={{ color: sides[1].color }}>
							{b}
							<span className="sr-only"> for {sides[1].name}</span>
						</span>
					</p>
					<div aria-hidden className="mt-2 flex h-3 gap-1 overflow-hidden rounded-full bg-white/8">
						{a > 0 && <span className="chart-bar" style={{ flexGrow: a, background: sides[0].color }} />}
						{b > 0 && <span style={{ flexGrow: b, background: sides[1].color }} />}
					</div>
				</li>
			))}
		</ul>
	);
}

/** Two columns of facts with what they are in the middle. */
function FactTable({ rows, sides }) {
	return (
		<table className="w-full table-fixed text-[15px]">
			<thead>
				<tr className="text-sm md:text-base">
					<th scope="col" className="pb-3 text-left font-semibold" style={{ color: sides[0].color }}>
						{sides[0].name}
					</th>
					<td />
					<th scope="col" className="pb-3 text-right font-semibold" style={{ color: sides[1].color }}>
						{sides[1].name}
					</th>
				</tr>
			</thead>
			<tbody className="divide-y divide-white/10">
				{rows.map(([label, a, b]) => (
					<tr key={label}>
						<td className="py-3.5 text-left text-lg font-bold tabular-nums md:text-xl">{a ?? '–'}</td>
						<th scope="row" className="px-2 text-center font-medium text-text-2">
							{label}
						</th>
						<td className="py-3.5 text-right text-lg font-bold tabular-nums md:text-xl">{b ?? '–'}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

const started = (item) => (item?.finish_text ? (item.grid ? `P${item.grid}` : 'Pit lane') : null);
const moved = (item) => {
	if (!item?.finish || !item.grid) return null;
	const by = item.grid - item.finish;
	return by === 0 ? 'None' : by > 0 ? `▲ ${by}` : `▼ ${-by}`;
};

/** One race: from the start to the flag, the gap between them, and the way to every lap. */
export async function RaceFacts({ items, choice, sides }) {
	const { isTeam, year, race } = choice;
	const [result, page] = await Promise.all([getRaceResult(year, race.round), racePage(year, race.round)]);
	const cars = items.map((item) => (isTeam ? item?.cars?.[0] : item));
	const find = (item) => item && result?.find((row) => row.driver_id === item.driver_id || (row.driver_code && row.driver_code === item.code) || (row.grid === (item.grid ?? 0) && row.result === item.finish_text));
	const rows = cars.map(find);
	const gap = rows.every((row, i) => row && cars[i].finish) ? raceGap(rows[0], rows[1]) : null;
	const back = gap && (cars[0].finish < cars[1].finish ? 1 : 0);
	const codes = isTeam ? items.map((item) => item?.cars?.[0]?.code) : sides.map((side) => side.code);
	const pair = (label, read) => [label, read(items[0]), read(items[1])];
	return (
		<>
			<FactTable
				sides={sides}
				rows={[
					...(isTeam ? [pair('Cars', (item) => item?.cars?.map((car) => `${car.name.split(' ').at(-1)} ${placeText(car)}`).join(', ') || null)] : []),
					pair(isTeam ? 'Best start' : 'Started', started),
					pair(isTeam ? 'Best finish' : 'Finished', (item) => item && placeText(item)),
					...(isTeam ? [] : [pair('Places won', moved)]),
					['Gap', ...[0, 1].map((i) => (gap ? (i === back ? `+${gap}` : 'Ahead') : null))],
					pair('Points', (item) => (item?.finish_text ? points(item.points) : null)),
					pair('Championship after it', (item) => item?.place && `P${item.place}`),
				]}
			/>
			{!result && <Unknown>The gap can’t be reached right now.</Unknown>}
			{page && (
				<div className="mt-6 flex flex-wrap items-center gap-4">
					<Button look="red" href={raceHref(year, race.round, 'laps', { drivers: codes.filter(Boolean).join(',') })}>
						<FaStopwatch aria-hidden /> {page === 'laps' ? 'Every lap of both' : 'The whole result'}
					</Button>
					{page === 'laps' && <p className="text-[15px] text-text-2">Lap times, best laps, sectors, tyres and the gap through the race.</p>}
				</div>
			)}
		</>
	);
}

export async function CareerBars({ a, b, choice, sides, names }) {
	const careers = await getCareers(a, b, choice);
	if (!careers) return <p className="text-[15px] text-text-2">Career totals can’t be reached right now. Try again in a minute.</p>;
	const row = (label, field, more) => ({ label, a: careers[0][field], b: careers[1][field], ...more });
	const share = (label, field) => {
		const [one, two] = careers.map((career) => rate(career[field], career.career_entries));
		return { label, a: one.value, b: two.value, text: [one.text, two.text] };
	};
	const since = careers.map((career) => career.fastest_laps_since).find(Boolean);
	// Zero from years that were never counted is not a zero.
	const fastest = careers.map((career) => (career.fastest_laps_since && !career.career_fastest_laps ? null : career.career_fastest_laps));
	return (
		<>
			<p className="mb-6 max-w-3xl text-lg text-pretty text-white/85">{careerStory(careers, names)}</p>
			<Wide
				a={sides[0]}
				b={sides[1]}
				rows={[
					row('Titles', 'world_championships'),
					row('Wins', 'career_wins'),
					share('Races won', 'career_wins'),
					row('Podiums', 'career_podiums'),
					share('Races on the podium', 'career_podiums'),
					row('Poles', 'career_poles'),
					{ label: since ? `Fastest laps since ${since}` : 'Fastest laps', a: fastest[0], b: fastest[1] },
					row('Races', 'career_entries'),
					row('Seasons', 'seasons'),
					row('Points', 'career_points', { text: careers.map((career) => points(career.career_points)) }),
				]}
			/>
			<Unknown>A win was 8 points in the 1950s and is 25 today, so rates compare eras better than points.</Unknown>
		</>
	);
}

/** Championship places: teams by year, drivers by how far into their career they were. */
export async function CareerPlaces({ a, b, choice, sides }) {
	const { isTeam } = choice;
	const both = await Promise.all([a, b].map((row) => (isTeam ? getTeamSeasons(row.id) : getDriverSeasons(row.id))));
	if (!both.every(Boolean)) return <p className="text-[15px] text-text-2">The seasons can’t be reached right now. Try again in a minute.</p>;
	const lines = both.map((seasons) =>
		isTeam ? withGaps(seasons).map((season) => ({ x: season.year, y: season.place })) : seasons.map((season, i) => ({ x: i + 1, y: season.place }))
	);
	if (!lines.some((line) => line.filter((point) => point.y).length > 1)) return <p className="text-[15px] text-text-2">There is no second season to draw a line to yet.</p>;
	const lowest = Math.max(5, ...lines.flat().map((point) => point.y ?? 0));
	const years = lines.flat().map((point) => point.x);
	const labels = isTeam ? null : Object.fromEntries(Array.from({ length: Math.max(...years) }, (_, i) => [i + 1, `Season ${i + 1}: ${both.map((seasons) => (seasons[i] ? `${seasons[i].year} ${getTeamName(seasons[i].team_name, seasons[i].year)}` : null)).filter(Boolean).join(' and ')}`]));
	return (
		<Lines
			places
			height={340}
			labelWidth={110}
			yDomain={[1, lowest]}
			titles={labels}
			summary={`Final championship places of ${a.name} and ${b.name}, ${isTeam ? 'year by year' : 'from their first season on'}.`}
			series={[a, b].map((row, i) => ({ id: row.id, label: sides[i].name, name: row.name, color: sides[i].color, dashed: i === 1 && sides[1].dashed, dots: lines[i].length > 30 ? undefined : 'small', points: lines[i] }))}
		/>
	);
}

/** Colours that can be told apart: teammates share one, so the second becomes white and dashed. */
export function sidesOf(a, b, names) {
	const same = a.color === b.color;
	return [
		{ name: names[0], color: onBlack(a.color), code: a.code },
		{ name: names[1], color: same ? '#e8e8ea' : onBlack(b.color), code: b.code, dashed: same },
	];
}
