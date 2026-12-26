'use client';

import Select from '@/components/ui/Select';
import { Failed, Slot, Slots } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import Link from '@/components/common/IntentLink';
import { raceHref } from '@/lib/nav';
import { flagBands } from '@/lib/race/session';
import { useMedia } from '@/lib/useMedia';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loading, Missing } from '../RaceGate';
import { useRace } from '../RaceProvider';
import LapCharts from './LapCharts';
import { BestSectors, LapTable } from './LapTables';
import Result, { Shown } from './Result';
import SpeedTrace from './SpeedTrace';
import { useSession, useTraces, useWeekend } from './useSession';

const PHONE_TABS = [
	{ value: 'result', label: 'Result' },
	{ value: 'charts', label: 'Charts' },
	{ value: 'laps', label: 'Laps' },
];
const MOST = 4;
const RACE = 'Race';
/** How the old Telemetry page wrote them. */
const SHORT = { R: RACE, Q: 'Qualifying', S: 'Sprint', SQ: 'Sprint Qualifying', SS: 'Sprint Shootout', FP1: 'Practice 1', FP2: 'Practice 2', FP3: 'Practice 3' };

/** ?session=Qualifying, so a link opens what you were looking at. */
const sessionAsked = () => {
	const asked = (typeof window !== 'undefined' && new URLSearchParams(location.search).get('session')) || RACE;
	return SHORT[asked] ?? asked;
};
function keepSession(name) {
	const query = new URLSearchParams(location.search);
	if (name === RACE) query.delete('session');
	else query.set('session', name);
	const text = query.toString().replaceAll('%2C', ',');
	history.replaceState(history.state, '', text ? `?${text}` : location.pathname);
}

function Panel({ title, lead, children, className = '' }) {
	return (
		<section className={`panel p-4 sm:p-5 ${className}`}>
			<h2 className="text-lg font-bold">{title}</h2>
			{lead && <p className="mt-1 text-[15px] text-text-2">{lead}</p>}
			<div className="mt-4">{children}</div>
		</section>
	);
}

/** How a session unfolded on the clock: the result, lap times, tyres, speed and sectors. */
export default function LapsView() {
	const { phase, race, row, clock, year, round, chosen, setChosen } = useRace();
	const router = useRouter();
	const wide = useMedia('(min-width: 1100px)');
	const weekend = useWeekend();
	const [name, setName] = useState(sessionAsked);
	const [tab, setTab] = useState('result');
	const { session, error, retry } = useSession(name);
	const traces = useTraces(name === 'Race');

	// The race stands still while its laps are read.
	useEffect(() => clock?.pause(), [clock]);

	if (phase === 'loading') return <Loading />;
	if (error?.status === 404 && name === 'Race') return <Missing />;

	const picker = weekend.length > 1 && (
		<Select label="Session" hideLabel value={name} options={weekend.map((value) => ({ value, label: value }))} onChange={(value) => {
			setName(value);
			keepSession(value);
		}} className="w-52" />
	);
	const head = (
		<div className="mb-5 flex flex-wrap items-center justify-between gap-4">
			<div>
				<h2 className="text-2xl font-bold tracking-[-0.01em]">{name === 'Race' ? 'The race, lap by lap' : name}</h2>
				{session?.hasLaps && <p className="mt-1 text-[15px] text-text-2">Choose up to four drivers from the result.</p>}
			</div>
			{picker}
		</div>
	);
	if (error) {
		return (
			<Frame>
				{head}
				<Failed what={name === 'Race' ? 'this result' : name} error={error} onRetry={retry} />
			</Frame>
		);
	}
	if (!session) {
		return (
			<Frame>
				{head}
				<Slots label={`Loading ${name}`} className="grid gap-5 min-[1100px]:grid-cols-[minmax(400px,460px)_minmax(0,1fr)]">
					<Slot className="h-[60rem]" />
					<Slot className="h-[60rem]" />
				</Slots>
				{name !== 'Race' && <p className="mt-4 text-[15px] text-text-2">The first time someone opens a session it takes up to ten seconds. After that it opens at once.</p>}
			</Frame>
		);
	}

	const here = chosen.filter((id) => session.laps.get(id)?.length);
	const shown = here.length ? here : session.people.filter((one) => session.laps.get(one.id)?.length).slice(0, 2).map((one) => one.id);
	const people = shown.map((id) => session.people.find((one) => one.id === id)).filter(Boolean);
	const toggle = (id) => setChosen(shown.includes(id) ? shown.filter((other) => other !== id) : [...shown, id].slice(-MOST));
	const watch = (lap, id) => {
		clock.seek(Math.max(0, (session.laps.get(id)[lap.lap - 2]?.end ?? 0) - 1));
		setChosen([id, ...shown.filter((other) => other !== id)]);
		router.push(raceHref(year, round, 'replay'), { scroll: false });
	};

	const result = (
		<Panel title="Result" className="self-start">
			<Result session={session} shown={shown} onToggle={toggle} />
		</Panel>
	);
	if (!session.hasLaps) {
		return (
			<Frame>
				{head}
				<div className="mx-auto max-w-4xl">
					<p className="mb-5 rounded-2xl border border-white/12 bg-white/5 px-5 py-4 text-[15px]">
						{phase === 'failed' && name === 'Race' ?
							'The lap times didn’t load. Reload the page to try again.'
						: year < 2018 ?
							`There are no lap times for ${year}: the timing data starts in 2018.`
						: race?.resultOnly || row?.state === 'guess' ?
							'The source gives the lap times of this race only to paid accounts, which this site doesn’t have.'
						: row?.state === 'possible' ?
							'Lap times appear here once this race has been prepared for the replay.'
						: row?.state === 'absent' ?
							'This race isn’t in our replay library yet, so its lap times aren’t here either.'
						:	'The source has no lap times for this session.'}{' '}
						<Link href={raceHref(2021, 22, 'laps')} className="font-semibold underline underline-offset-4">Abu Dhabi 2021 has every lap</Link>.
					</p>
					{result}
				</div>
			</Frame>
		);
	}

	const charts = (
		<>
			<Panel title={name === 'Race' ? 'Lap by lap' : 'Lap times'}>
				<div className="mb-4"><Shown people={people} onToggle={toggle} /></div>
				<LapCharts session={session} people={people} bands={name === 'Race' ? flagBands(race) : []} totalLaps={name === 'Race' ? race.totalLaps : undefined} />
			</Panel>
			{name === 'Race' && race.header.traces && (
				<Panel title="Best lap, metre by metre" lead="Where one driver is faster than the other, from the cars’ own sensors.">
					{traces === false ? <p className="text-[15px] text-text-2">The speed data didn’t load. Reload the page to try again.</p>
					: traces ? <SpeedTrace traces={traces} people={people} />
					: <Slots label="Loading speed data"><Slot className="h-[33rem]" /></Slots>}
				</Panel>
			)}
		</>
	);
	const best = (
		<Panel title="Sectors">
			<BestSectors session={session} people={people} />
		</Panel>
	);
	const every = (
		<Panel title="Every lap">
			<LapTable session={session} people={people} onWatch={name === 'Race' ? watch : undefined} />
		</Panel>
	);

	if (!wide) {
		return (
			<Frame>
				{head}
				<Tabs label="Parts of this page" items={PHONE_TABS} value={tab} onChange={setTab} panel="laps-panel" className="stretch-tabs mb-4" />
				<div id="laps-panel" role="tabpanel" className="space-y-4">
					{{ result, charts, laps: <>{best}{every}</> }[tab]}
				</div>
			</Frame>
		);
	}
	return (
		<Frame>
			{head}
			<div className="grid items-start gap-5 min-[1100px]:grid-cols-[minmax(400px,460px)_minmax(0,1fr)]">
				<div className="space-y-5">
					{result}
					{every}
				</div>
				<div className="space-y-5">
					{charts}
					{best}
				</div>
			</div>
		</Frame>
	);
}

function Frame({ children }) {
	return (
		<div className="page-lamps relative flex-1 px-4 pt-6 pb-20 sm:px-6 lg:px-8" style={{ '--lamp-a': '122 43 208', '--lamp-b': '225 6 0' }}>
			<div className="mx-auto w-full max-w-[1800px]">{children}</div>
		</div>
	);
}
