'use client';

import LineChart from '@/components/ui/chart/LineChart';
import Button from '@/components/ui/Button';
import { Empty, Failed } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import { onBlack } from '@/lib/color';
import { points, shortRace } from '@/lib/season';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const SIDES = [
	{ value: 'drivers', label: 'Drivers' },
	{ value: 'teams', label: 'Teams' },
];
const LEADERS = 5;

const surname = (name) => name.split(' ').slice(1).join(' ') || name;

/**
 * Points after every round. Without favourites the first five have colour; with them, they do,
 * and whoever leads. Everybody else is a thin grey line. `season` is { year, rounds, drivers, teams }.
 */
export default function TitleFight({ season, favourites, height = 340 }) {
	const router = useRouter();
	const [side, setSide] = useState('drivers');
	const teams = side === 'teams';
	const mine = teams ? favourites?.teams : favourites?.drivers;

	const { series, summary } = useMemo(() => {
		if (!season) return {};
		const rows = teams ? season.teams : season.drivers;
		const own = (row) => mine?.includes(teams ? row.name : row.code);
		const followed = rows.some(own);
		const used = new Set();
		const lines = rows.map((row, place) => {
			const bright = followed ? own(row) || place === 0 : place < LEADERS;
			const second = bright && used.has(row.color); // a teammate has the same colour
			if (bright) used.add(row.color);
			return {
				id: row.id,
				name: row.name,
				label: bright ? (teams ? row.name : surname(row.name)) : undefined,
				color: bright ? onBlack(row.color) : 'rgb(255 255 255 / 0.55)',
				quiet: !bright,
				dashed: second,
				points: row.points.map(([x, y]) => ({ x, y })),
			};
		});
		const [first, next] = rows;
		if (!first) return { series: [] }; // a season before its first race
		return {
			series: lines.sort((a, b) => Number(a.quiet) - Number(b.quiet)),
			summary: `Points after every round of ${season.year}. ${first.name} has ${points(first.total)}${next ? `, ${next.name} ${points(next.total)}` : ''}.`,
		};
	}, [season, teams, mine]);

	if (!season) return <Failed what="the championship" onRetry={() => router.refresh()} />;
	if (!series.length) return <Empty title="No points yet">The lines start after the first race.</Empty>;
	const names = new Map(season.rounds.map((race) => [race.round, race.race_name]));
	return (
		<div className="panel flex h-full flex-col p-5 md:p-6">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<Tabs as="choice" size="sm" label="Championship of" items={SIDES} value={side} onChange={setSide} />
				<Button look="quiet" size="sm" href={`/standings${teams ? '?table=teams' : ''}`}>
					Full standings
				</Button>
			</div>
			<LineChart series={series} summary={summary} height={height} xTitle={(round) => shortRace(names.get(round))} yLabel={points} labelWidth={104} />
		</div>
	);
}
