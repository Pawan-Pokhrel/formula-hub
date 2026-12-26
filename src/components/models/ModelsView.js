import Link from '@/components/common/IntentLink';
import { Empty } from '@/components/ui/State';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import { count, percent, seconds, splitByWinner } from '@/lib/marks';
import { raceHref } from '@/lib/nav';
import Promise from './Promise';

const LAMPS = ['122 43 208', '225 6 0'];
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Two bars for one kind of lap: the model above, the simple guess below. */
function Miss({ row }) {
	const top = Math.max(row.mae, row.last_lap);
	const won = row.mae < row.last_lap;
	return (
		<li className="grid items-center gap-x-6 gap-y-2 border-t border-white/10 py-4 first:border-0 sm:grid-cols-[minmax(0,210px)_minmax(0,1fr)]">
			<div>
				<p className="text-[15px] leading-snug font-semibold">{row.label}</p>
				<p className="text-[13px] text-text-2">{count(row.laps)} laps</p>
			</div>
			<dl className="space-y-1.5">
				{[
					['Model', row.mae, won, 'bg-best'],
					['Last lap again', row.last_lap, !won, 'bg-white/60'],
				].map(([who, value, better, color]) => (
					<div key={who} className="grid grid-cols-[104px_minmax(0,1fr)_64px] items-center gap-3 text-[13px]">
						<dt className={better ? 'font-semibold' : 'text-text-2'}>{who}</dt>
						<dd aria-hidden className="h-3 overflow-hidden rounded-full bg-white/6">
							<span className={`chart-bar block h-full rounded-full ${color} ${better ? '' : 'opacity-45'}`} style={{ width: `${(value / top) * 100}%` }} />
						</dd>
						<dd className={`text-right text-[15px] tabular-nums ${better ? 'font-bold' : 'text-text-2'}`}>{seconds(value)}</dd>
					</div>
				))}
			</dl>
		</li>
	);
}

/** Every race as one column, the outline being the simple guess. Each opens its forecast. */
function ByRace({ rows, year }) {
	const mine = rows.filter((row) => row.year === year);
	const top = Math.max(...rows.map((row) => Math.max(row.mae, row.last_lap)));
	return (
		<div>
			<h3 className="text-[15px] font-semibold">{year}</h3>
			<ol className="mt-3 flex h-40 items-end gap-1">
				{mine.map((row) => {
					const lost = row.mae >= row.last_lap;
					const name = `${row.event} ${row.year}: model ${seconds(row.mae)}, last lap again ${seconds(row.last_lap)}`;
					return (
						<li key={row.round} className="h-full min-w-0 flex-1">
							<Link href={raceHref(row.year, row.round, 'forecast')} title={name} aria-label={name} className="group relative flex h-full items-end rounded-t-[4px]">
								<span aria-hidden className="absolute inset-x-0 bottom-0 rounded-t-[4px] border border-b-0 border-white/45 group-hover:border-white" style={{ height: `${(row.last_lap / top) * 100}%` }} />
								<span aria-hidden className={`w-full rounded-t-[4px] ${lost ? 'bg-red' : 'bg-best/75 group-hover:bg-best'}`} style={{ height: `${(row.mae / top) * 100}%` }} />
							</Link>
						</li>
					);
				})}
			</ol>
		</div>
	);
}

const Weak = ({ value, title, children }) => (
	<li className="panel relative overflow-hidden p-5">
		<p className="font-hero text-4xl leading-none font-black tracking-[-0.03em] tabular-nums">{value}</p>
		<h3 className="mt-3 text-[17px] leading-snug font-bold">{title}</h3>
		<p className="mt-2 text-[15px] text-text-2">{children}</p>
	</li>
);

/** What each model is asked, looks at, and was marked on. */
const HOW = [
	{
		name: 'Overtaking chance',
		where: 'Replay, under Battles',
		body: 'It looks at the gap, the pace of both cars over their last laps, the tyres they are on and how old those are, the teams, the weather, the flags and the laps left. It is never told the circuit or who is driving.',
	},
	{
		name: 'Race engineer',
		where: 'Strategy',
		body: 'Not a trained model. It drives the rest of the race hundreds of times with each stop, using this race’s own lap times, tyre wear and pit loss, and counts where the car ends up.',
	},
	{
		name: 'Next lap',
		where: 'Forecast',
		body: 'It looks at the last five laps, the driver and the team, the tyre and its age, the gap ahead and the point in the race. It is not told the circuit or the weather.',
	},
	{
		name: 'Trained strategy model',
		where: 'Strategy, as a second opinion',
		body: 'It learned what teams did from 2022 to 2025. It says what a team would usually do, not what is best.',
	},
];

export default function ModelsView({ card }) {
	if (!card?.passes || !card.laps) {
		return (
			<PageShell lamps={LAMPS}>
				<PageHeader title="How often the models are right" />
				<Empty title="The marks can’t be loaded right now">Reload the page in a minute.</Empty>
			</PageShell>
		);
	}
	const { laps, passes, engineer, strategy_model: trained } = card;
	const { good, bad } = splitByWinner(laps.where);
	const years = [...new Set(laps.by_race.map((row) => row.year))];
	const sc = bad.find((row) => row.label.startsWith('Safety'));
	return (
		<PageShell lamps={LAMPS}>
			<PageHeader
				eyebrow={`${laps.races} races, none of them learned from`}
				title="How often the models are right"
				lead="A forecast is only worth something if you know how far to trust it. So every model on this site is marked on races it had never seen, beside the simplest guess there is."
			/>
			<Promise card={card} />

			<Section
				title={`A normal lap, to within ${laps.steady.mae.toFixed(2)} s`}
				lead={`“Same as last lap” misses by ${laps.steady.last_lap.toFixed(2)} s, so the model’s edge is real but small. Nine in ten normal laps land within ${laps.steady.p90.toFixed(1)} s of its forecast.`}
			>
				<div className="grid gap-5 xl:grid-cols-2">
					<div className="panel p-5 sm:p-6">
						<h3 className="text-lg font-bold">Where it is closer</h3>
						<ul className="mt-2">{good.map((row) => <Miss key={row.label} row={row} />)}</ul>
						<h3 className="mt-5 border-t border-white/12 pt-5 text-lg font-bold">Where it is worse</h3>
						<ul className="mt-2">{bad.map((row) => <Miss key={row.label} row={row} />)}</ul>
					</div>
					<div className="panel flex flex-col p-5 sm:p-6">
						<h3 className="text-lg font-bold">Race by race</h3>
						<p className="mt-1 text-[15px] text-text-2">
							Closer than “same as last lap” in {laps.closer_than_last_lap} of {laps.races} races. The column is its average miss, the outline the simple guess, and red a race it lost. Press one to see its forecasts.
						</p>
						<div className="mt-7 flex flex-1 flex-col justify-around gap-8">{years.map((year) => <ByRace key={year} rows={laps.by_race} year={year} />)}</div>
					</div>
				</div>
			</Section>

			<Section title="Where they fail" lead="Worth knowing before you believe one.">
				<ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
					{sc && (
						<Weak value={seconds(sc.mae)} title="Off on a lap behind the safety car">
							No lap-time model can see one coming. Repeating the last lap does better here, with {seconds(sc.last_lap)}. The Forecast page warns you on those laps.
						</Weak>
					)}
					<Weak value={percent(engineer.bins.at(-1).happened)} title={`When the engineer said ${percent(engineer.bins.at(-1).said)}`}>
						It is a little too sure at the top end, and that is with only the cars that reached the finish. A late safety car can undo any lead.
					</Weak>
					<Weak value={engineer.place_error.toFixed(1)} title="Places off when the engineer names a finish">
						Assuming nobody passes anybody any more is closer, with {engineer.place_error_order_now.toFixed(1)}. Use it to compare stops, not to call the result.
					</Weak>
					{trained && (
						<Weak value={`${Math.round(trained.laps_off)} laps`} title="Off when the trained model names a stop">
							A fixed guess is off by {trained.laps_off_simple.toFixed(1)}. It also picks the next tyre right in {percent(trained.tyre_right)} of cases, where always naming the most common one gets {percent(trained.tyre_right_simple)}. So it is only a second opinion.
						</Weak>
					)}
				</ul>
			</Section>

			<Section title="What each one looks at">
				<dl className="grid gap-x-10 md:grid-cols-2">
					{HOW.map((one) => (
						<div key={one.name} className="border-t border-white/12 py-5">
							<dt className="flex flex-wrap items-baseline justify-between gap-x-4">
								<span className="text-[17px] font-bold">{one.name}</span>
								<span className="text-[13px] text-text-2">{one.where}</span>
							</dt>
							<dd className="mt-2 max-w-prose text-[15px] text-text-2">{one.body}</dd>
						</div>
					))}
				</dl>
			</Section>

			<Section title="How they are marked">
				<div className="max-w-3xl space-y-4 text-[15px] leading-relaxed text-text-2">
					<p>
						The passing and lap models are trained again without a group of races, then asked about exactly those races, until every race has been asked once: {count(passes.pairs)} pairs of cars and {count(laps.steady.laps)} normal laps. The engineer was asked {count(engineer.calls + engineer.refused)} times in {engineer.races} races, only about cars that finished and had one stop or none to come. It gave no answer {count(engineer.refused)} times because the race was wet, stopped or too young to judge. The trained strategy model is asked about {trained?.season} only, because it learned from the other seasons.
					</p>
					<p>
						A pass counts only when it happened on track. Places won because the car ahead went to the pits are left out, and so are pairs where the pass was already done when we asked. With them the marks looked much better, and they were wrong.
					</p>
					<p>
						One script works all of this out from the stored races, and nothing here is typed in by hand. Last run on {day(card.made)}:
					</p>
					<pre className="overflow-x-auto rounded-xl border border-white/12 bg-black/60 px-4 py-3 font-mono text-sm text-white"><code>python -m ml.scorecard</code></pre>
				</div>
			</Section>
		</PageShell>
	);
}
