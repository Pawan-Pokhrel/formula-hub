'use client';

import Circuit from '@/components/ui/Circuit';
import Flag from '@/components/ui/Flag';
import Tabs from '@/components/ui/Tabs';
import { getCountryCode } from '@/lib/circuits';
import { daysUntil, openerAfter } from '@/lib/races/opener';
import { useState, useSyncExternalStore } from 'react';

const CLOCKS = [
	{ value: 'mine', label: 'Your time' },
	{ value: 'track', label: 'Track time' },
];
const SHAPE = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
const STATES = { completed: 'Done', 'in-progress': 'Now', upcoming: '' };

function subscribe(tell) {
	const timer = setInterval(tell, 1000);
	return () => clearInterval(timer);
}
/** Seconds since 1970 by this visitor's clock. Null on the server, which doesn't know it. */
export const useSeconds = () => useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => null);

/** "2026-07-05T15:00:00+01:00" read as it stands on the wall at the circuit. */
function when({ start_utc: start, start_track: there }, clock) {
	if (clock === 'track' && there) return new Intl.DateTimeFormat('en-GB', { ...SHAPE, timeZone: 'UTC' }).format(new Date(`${there.slice(0, 19)}Z`));
	return new Intl.DateTimeFormat('en-GB', SHAPE).format(new Date(start));
}

export function Countdown({ date }) {
	const now = useSeconds();
	const left = now === null ? null : Math.max(0, Math.floor(new Date(date) / 1000) - now);
	const parts = left === null ? [null, null, null, null] : [Math.floor(left / 86_400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
	const words = ['days', 'hours', 'min', 's'];
	if (left === 0) return <p className="text-lg font-bold">It has started.</p>;
	return (
		<p className="flex gap-2" role="timer" aria-label={left === null ? 'Time until the start' : `${parts[0]} days, ${parts[1]} hours and ${parts[2]} minutes until the start`}>
			{parts.map((part, i) => (
				<span key={words[i]} aria-hidden className="grid min-w-[62px] justify-items-center rounded-xl border border-white/20 bg-black/50 px-2 py-2">
					<span className="font-hero text-[28px] leading-none font-black tabular-nums">{part === null ? '–' : String(part).padStart(2, '0')}</span>
					<span className="mt-1 text-[13px] text-white/85">{words[i]}</span>
				</span>
			))}
		</p>
	);
}

/** The sessions of a weekend, in the visitor's time or in the circuit's. */
export function Sessions({ sessions }) {
	const [clock, setClock] = useState('mine');
	const known = useSeconds() !== null;
	const both = sessions.some((session) => session.start_track);
	// What "your time" is depends on the visitor, so the first picture leaves it open.
	return (
		<div>
			{both && <Tabs as="choice" size="sm" label="Show times in" items={CLOCKS} value={clock} onChange={setClock} className="mb-3" />}
			<ul className="divide-y divide-white/12">
				{sessions.map((session) => (
					<li key={session.name} className={`flex min-h-11 items-center gap-3 text-[15px] ${session.status === 'completed' ? 'text-white/70' : ''}`}>
						<span className="flex-1 font-semibold">{session.name}</span>
						{STATES[session.status] && <span className={`text-[13px] font-semibold ${session.status === 'in-progress' ? 'text-red-300' : ''}`}>{STATES[session.status]}</span>}
						<time dateTime={session.start_utc} className="tabular-nums">
							{known || clock === 'track' ? when(session, clock) : '–'}
						</time>
					</li>
				))}
			</ul>
		</div>
	);
}

/** The winter: who won the season that is over, and the days to the first race of the next one. */
function Winter({ opener, over, now, className }) {
	const days = now === null ? null : Math.max(0, daysUntil(opener.race_day, new Date(now * 1000)));
	const date = (iso, shape) => new Intl.DateTimeFormat('en-GB', { ...shape, timeZone: 'UTC' }).format(new Date(iso));
	return (
		<div className={`panel panel-red relative overflow-hidden p-6 ${className}`}>
			<Circuit race={opener.circuit_id} weight={1.2} className="pointer-events-none absolute -top-6 -right-6 h-56 w-56 text-white/14" />
			<div className="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
				<div>
					<p className="text-sm font-semibold text-red-200">{over.champion} won {over.year}. Next up</p>
					<h2 className="mt-1 text-2xl leading-tight font-bold">{opener.name}</h2>
					<p className="mt-2 flex items-center gap-2.5 text-[15px] text-white/85">
						<Flag code={getCountryCode(opener.country)} /> {opener.place}, {date(opener.first_day, { day: 'numeric' })} to {date(opener.race_day, { day: 'numeric', month: 'long', year: 'numeric' })}
					</p>
					<p className="mt-1 text-[13px] text-text-2">{opener.sprint ? 'A sprint weekend. ' : ''}Start times are not out yet.</p>
				</div>
				<p className="flex items-baseline gap-2.5">
					<span className="font-hero text-[72px] leading-[0.8] font-black tracking-[-0.04em] tabular-nums">{days ?? '–'}</span>
					<span className="text-lg font-semibold text-white/85">{days === 1 ? 'day' : 'days'} to the race</span>
				</p>
			</div>
		</div>
	);
}

/** The next race with its countdown, or what is true when none is known. */
export default function NextRace({ next, over, compact = false, className = '' }) {
	const now = useSeconds();
	const opener = next ? null : openerAfter(over, (now ?? 0) * 1000);
	if (opener) return <Winter opener={opener} over={over} now={now} className={className} />;
	if (!next) {
		return (
			<div className={`panel panel-red flex flex-col justify-center gap-2 p-6 ${className}`}>
				<h2 className="text-xl font-bold">{over ? `The ${over.year} season is over` : 'No race ahead'}</h2>
				<p className="text-[15px] text-text-2">
					{over ? `${over.champion} is champion. ` : ''}The first race of the next season appears here as soon as its date is published.
				</p>
			</div>
		);
	}
	return (
		<div className={`panel panel-red relative overflow-hidden p-6 ${className}`}>
			<Circuit race={next.circuit_id} weight={1.2} className="pointer-events-none absolute -top-4 -right-6 h-52 w-52 text-white/14" />
			<div className="relative flex h-full flex-col gap-5">
				<div>
					<p className="text-sm font-semibold text-red-200">{next.raceWeek ? 'This weekend' : 'Next race'}</p>
					<h2 className="mt-1 text-2xl leading-tight font-bold">{next.name}</h2>
					<p className="mt-2 flex items-center gap-2.5 text-[15px] text-white/85">
						<Flag code={getCountryCode(next.country)} /> {[next.location, next.country].filter(Boolean).join(', ')}
					</p>
				</div>
				<Countdown date={next.date} />
				{next.sessions.length > 0 && !compact && <Sessions sessions={next.sessions} />}
			</div>
		</div>
	);
}
