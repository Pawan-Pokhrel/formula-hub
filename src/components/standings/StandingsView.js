'use client';

import Link from '@/components/common/IntentLink';
import LineChart from '@/components/ui/chart/LineChart';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import Photo from '@/components/ui/Photo';
import Select from '@/components/ui/Select';
import { Empty, Failed } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import Tower from '@/components/ui/Tower';
import { onBlack, teamVars, toRgb } from '@/lib/color';
import { setQuery } from '@/lib/query';
import { hasRounds, points, shortRace, tableAfter } from '@/lib/season';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState, useTransition } from 'react';
import LeaderPlate from './LeaderPlate';
import { RecentResults } from './Results';
import RoundSlider from './RoundSlider';

const FIRST_TEAMS_SEASON = 1958;
const CAR_PHOTOS_FROM = 2026;
const TABLES = [
	{ value: 'drivers', label: 'Drivers' },
	{ value: 'teams', label: 'Teams' },
];
const COLUMNS = 'grid grid-cols-[40px_40px_minmax(0,1fr)_auto] items-center gap-x-3 md:grid-cols-[48px_44px_minmax(0,1fr)_64px_76px_84px] md:gap-x-4 lg:grid-cols-[48px_44px_minmax(0,1fr)_172px_52px_64px_76px_84px]';

function Podium() {
	return (
		<svg viewBox="0 0 300 200" className="mr-[400px] h-[170px] w-[255px]" fill="currentColor">
			<path d="M100 40h100v160H100z" />
			<path d="M0 95h96v105H0z" opacity="0.75" />
			<path d="M204 125h96v75h-96z" opacity="0.55" />
		</svg>
	);
}

function Row({ row, isTeam, href }) {
	const Box = href ? Link : 'div';
	return (
		<Box
			{...(href && { href })}
			className={`standing ${COLUMNS} h-[60px] rounded-xl border border-white/12 pr-4 pl-2 md:pr-5 ${href ? 'transition-colors hover:border-white/50' : ''}`}
			style={teamVars(row.color)}
		>
			<span className="tower-place grid h-9 place-items-center rounded-lg text-lg font-black tabular-nums">{row.place}</span>
			{isTeam ?
				<span className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/35">
					{row.logo ?
						<Image src={row.logo} alt="" width={26} height={26} className="h-6 w-6 object-contain" />
					:	<span aria-hidden className="h-3 w-3 rounded-full" style={{ background: row.color }} />}
				</span>
			:	<Photo code={row.face ? row.code : null} number={row.number ?? row.code ?? row.name.split(' ').at(-1).slice(0, 3).toUpperCase()} color={row.color} />}
			<span className="min-w-0">
				<span className="block truncate text-[15px] font-bold md:text-[17px]">
					{row.name}
					{!isTeam && row.code && <span className="ml-2 text-[13px] font-semibold text-white/75 max-md:hidden">{row.code}</span>}
				</span>
				{!isTeam && <span className="block truncate text-[13px] text-white/75">{row.teamName}</span>}
			</span>
			<RecentResults items={row.recent} className="max-lg:hidden" />
			<span className="text-right text-[15px] tabular-nums max-lg:hidden">{row.winsSoFar}</span>
			<span className="text-right text-[15px] text-white/80 tabular-nums max-md:hidden">{row.place === 1 ? '–' : points(row.ahead)}</span>
			<span className="text-right text-[15px] text-white/80 tabular-nums max-md:hidden">{row.place === 1 ? '–' : `−${points(row.gap)}`}</span>
			<span className="text-right">
				<span className="block text-lg font-black tabular-nums">{points(row.total)}</span>
				<span className="block text-xs text-white/75 tabular-nums md:hidden">{row.place === 1 ? 'Leader' : `−${points(row.gap)}`}</span>
			</span>
		</Box>
	);
}

/** Why the slider isn't there, in one true sentence. */
function whyNoRounds(year, isTeam) {
	return isTeam ?
			`The points by round don’t add up to the published ${year} team table, because of a penalty or an old scoring rule. So only the final table is shown.`
		:	`The ${year} scoring rules can’t be rebuilt from the results alone, so only the final table is shown.`;
}

export default function StandingsView({ year, years, story, start }) {
	const router = useRouter();
	const [loading, startLoading] = useTransition();
	const [table, setTable] = useState(start.table);
	const [chosen, setChosen] = useState(start.round);
	const isTeam = table === 'teams';

	const done = useMemo(() => story?.rounds.filter((round) => round.done) ?? [], [story]);
	const last = done.at(-1)?.round ?? null;
	const round = done.some((item) => item.round === chosen) ? chosen : last;
	const rows = useMemo(() => story?.[table] ?? [], [story, table]);
	const canReplay = hasRounds(rows) && done.length > 1;
	const standings = useMemo(() => tableAfter(rows, canReplay ? round : null), [rows, round, canReplay]);
	const isEnd = !canReplay || round === last;

	const leaders = useMemo(() => {
		if (!canReplay) return [];
		return done.map(({ round: at }) => rows.find((row) => row.rounds.some((item) => item.round === at && item.place === 1))?.color ?? '#6b7280');
	}, [rows, done, canReplay]);

	const chart = useMemo(() => {
		if (!canReplay) return null;
		const top = rows.slice(0, 5);
		const used = new Set();
		return top.map((row) => {
			// Teammates share a colour, so the second one gets a dashed line.
			const dashed = used.has(row.color);
			used.add(row.color);
			return {
				id: row.id,
				label: isTeam ? row.name.replace(/ (Racing|F1 Team)$/, '') : row.name.split(' ').at(-1),
				name: row.name,
				color: onBlack(row.color),
				dashed,
				points: done.map(({ round: at }) => ({ x: at, y: row.rounds.find((item) => item.round === at)?.total ?? null })),
			};
		});
	}, [rows, done, canReplay, isTeam]);

	const pickRound = useCallback(
		(next) => {
			setChosen(next);
			setQuery({ round: next === last ? null : next });
		},
		[last]
	);
	const pickTable = (next) => {
		setTable(next);
		setQuery({ table: next === 'drivers' ? null : next });
	};
	const pickYear = (next) =>
		startLoading(() => router.replace(`/standings?${new URLSearchParams({ season: next, ...(isTeam && { table }) })}`, { scroll: false }));

	const leader = standings[0];
	const champion = Boolean(story?.final && isEnd);
	const lamp = leader ? toRgb(leader.color).join(' ') : '225 6 0';

	return (
		<PageShell lamps={[lamp, '225 6 0']}>
			<PageHeader
				title={`${year} standings`}
				lead={
					champion && canReplay ? 'The final table. Move the slider to see how the season got there.'
					: champion ? 'The final table.'
					: story ? 'The championship so far, after every round.'
					: undefined
				}
				motif={<Podium />}
				actions={
					<>
						<Select label="Season" value={year} onChange={pickYear} options={years.map((value) => ({ value, label: String(value) }))} className="w-32" />
						<Tabs label="Table" as="choice" items={TABLES} value={table} onChange={pickTable} />
					</>
				}
			/>

			<div className={`transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
				{!story && <Failed what={`the ${year} standings`} onRetry={() => startLoading(() => router.refresh())} />}
				{story && !leader && (
					<Empty title={isTeam && year < FIRST_TEAMS_SEASON ? 'No teams’ title yet' : 'No points yet'}>
						{isTeam && year < FIRST_TEAMS_SEASON ? 'The constructors’ championship began in 1958.' : 'The table starts with the first race.'}
					</Empty>
				)}
				{leader && (
					<>
						<LeaderPlate
							key={leader.id}
							leader={leader}
							next={standings[1]}
							isTeam={isTeam}
							champion={champion}
							carYear={year >= CAR_PHOTOS_FROM}
							label={
								champion ? `${year} ${isTeam ? 'constructors’' : 'world'} champion${isTeam ? 's' : ''}`
								: canReplay ? `Leading after the ${done.find((item) => item.round === round)?.race_name}`
								: 'Leading'
							}
						/>
						<div className="mt-5">
							{canReplay ?
								<RoundSlider rounds={done} at={round} onChange={pickRound} leaders={leaders} />
							:	done.length > 1 && <p className="panel px-5 py-4 text-[15px] text-text-2">{whyNoRounds(year, isTeam)}</p>}
							{!isTeam && canReplay && story.counted > 0 && (
								<p className="mt-3 text-[15px] text-text-2">In {year} only a driver’s best {story.counted} results counted, and the totals here follow that rule.</p>
							)}
						</div>

						<div className="mt-8">
							<div aria-hidden className={`${COLUMNS} mb-2 pr-5 pl-2 text-[13px] font-medium text-text-2 max-md:hidden`}>
								<span className="text-center">Place</span>
								<span />
								<span>{isTeam ? 'Team' : 'Driver'}</span>
								<span className="max-lg:hidden">{isTeam ? 'Best car, last five' : 'Last five races'}</span>
								<span className="text-right max-lg:hidden">Wins</span>
								<span className="text-right">To next</span>
								<span className="text-right">To first</span>
								<span className="text-right">Points</span>
							</div>
							<Tower rows={standings} rowHeight={66} label={`${year} ${isTeam ? 'teams' : 'drivers'} championship`}>
								{(row) => <Row row={row} isTeam={isTeam} href={row.slug && `/${isTeam ? 'teams' : 'drivers'}/${row.slug}`} />}
							</Tower>
						</div>

						{chart && (
							<Section title="The title fight" lead={isTeam ? 'Points of the top five teams after each round.' : 'Points of the top five after each round. Teammates share a colour, so the second one is dashed.'}>
								<div className="panel p-4 md:p-6">
									<LineChart
										key={table}
										series={chart}
										height={360}
										markX={isEnd ? null : round}
										labelWidth={110}
										yDomain={[0, Math.max(...chart.flatMap((line) => line.points.map((point) => point.y ?? 0)))]}
										yLabel={points}
										xTitle={(at) => `Round ${at}, ${shortRace(done.find((item) => item.round === at)?.race_name)}`}
										summary={`Points by round. ${chart.map((line) => `${line.name} ${points(line.points.at(-1).y)}`).join(', ')}.`}
									/>
								</div>
							</Section>
						)}
					</>
				)}
			</div>
		</PageShell>
	);
}
