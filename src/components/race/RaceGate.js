'use client';

import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import { Empty, Failed } from '@/components/ui/State';
import { NO_POSITIONS } from '@/lib/races/find';
import { loginHref, raceHref } from '@/lib/nav';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname } from 'next/navigation';
import { usePrepareRace } from '../races/usePrepareRace';
import { useRace } from './RaceProvider';

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

function Middle({ children }) {
	return <div className="grid flex-1 place-items-center px-4 py-16">{children}</div>;
}

/** What a race page shows until its race is here, or when there is none. */
export default function RaceGate({ children }) {
	const { phase, error, retry } = useRace();
	if (phase === 'ready') return children;
	if (phase === 'failed') {
		return (
			<Middle>
				<Failed what="this race" error={error} onRetry={retry} className="w-full max-w-2xl" />
			</Middle>
		);
	}
	if (phase === 'missing') return <Missing />;
	return <Loading />;
}

export function Loading() {
	const { row } = useRace();
	return (
		<Middle>
			<div role="status" className="grid place-items-center gap-4 text-center">
				<Circuit race={row} draw className="h-56 w-56 text-white/85" />
				<p className="text-[15px] text-text-2">Loading the race</p>
			</div>
		</Middle>
	);
}

/** For the pages that live on lap times, when only the result is public. */
export function OnlyResult({ children }) {
	const { year, round } = useRace();
	return (
		<Middle>
			<Empty
				title="No lap times for this race"
				action={
					<div className="mt-2 flex flex-wrap justify-center gap-2">
						<Button look="red" href={raceHref(year, round, 'laps')}>See the result</Button>
						<Button href="/races?show=ready">Choose another race</Button>
					</div>
				}
				className="w-full max-w-2xl"
			>
				{children} The source gives them only to paid accounts, which this site doesn’t have.
			</Empty>
		</Middle>
	);
}

/** Why there is no replay, and what can be done about it. */
export function Missing() {
	const { row, year, round, retry } = useRace();
	const { isAuthenticated } = useAuth();
	const path = usePathname();
	const { busy, message, waited, error, start } = usePrepareRace({ year, round, state: row?.state }, retry);
	const upcoming = row?.state === 'upcoming';
	const absent = row?.state === 'absent';
	const possible = !row || ['possible', 'guess', 'preparing', 'ready', 'estimated'].includes(row.state);
	return (
		<Middle>
			<div className="panel grid w-full max-w-2xl place-items-center gap-4 px-6 py-12 text-center">
				<Circuit race={row} className="h-36 w-36 text-white/60" />
				{upcoming ?
					<>
						<h2 className="text-xl font-bold">This race hasn’t happened yet</h2>
						<p className="max-w-md text-[15px] text-text-2">{row.date ? `It starts on ${DAY.format(new Date(row.date))}.` : 'The date is not set.'} The replay can be prepared a few hours after the finish.</p>
						<Button href="/races">See the calendar</Button>
					</>
				: !possible ?
					<>
						<h2 className="text-xl font-bold">{absent ? 'There is no replay of this race yet' : `There is no timing data for ${year}`}</h2>
						<p className="max-w-md text-[15px] text-text-2">{absent ? 'It isn’t in our replay library yet.' : 'Replays need positions for every second, and those exist from 2018 on.'} The result is known.</p>
						<div className="flex flex-wrap justify-center gap-2">
							{!path.endsWith('/laps') && <Button look="red" href={raceHref(year, round, 'laps')}>See the result</Button>}
							<Button href="/races/2021/22/replay">Watch Abu Dhabi 2021</Button>
						</div>
					</>
				: busy || row?.state === 'preparing' ?
					<>
						<span aria-hidden className="h-8 w-8 animate-spin rounded-full border-3 border-white/25 border-t-red" />
						<h2 className="text-xl font-bold">Preparing this race</h2>
						<p role="status" className="max-w-md text-[15px] text-text-2">{message || 'We are fetching every car’s position for every second. This takes a few minutes, and you can leave this page open.'}</p>
						<p aria-hidden className="font-hero text-2xl font-black tabular-nums">{waited}</p>
					</>
				:	<>
						<h2 className="text-xl font-bold">This race isn’t ready yet</h2>
						<p className="max-w-md text-[15px] text-text-2">
							{error ? error.message : row?.state === 'guess' ? NO_POSITIONS : 'It has to be prepared once, which takes a few minutes. After that it opens at once for everyone.'}
						</p>
						{isAuthenticated ?
							<Button look="red" onClick={start}>{error ? 'Try again' : 'Prepare this race'}</Button>
						:	<Button look="red" href={loginHref(path)}>Sign in to prepare it</Button>}
						<div className="flex flex-wrap justify-center gap-2">
							{!path.endsWith('/laps') && <Button href={raceHref(year, round, 'laps')}>See the result</Button>}
							<Button look="quiet" href="/races">Choose another race</Button>
						</div>
					</>
				}
			</div>
		</Middle>
	);
}
