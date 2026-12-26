'use client';

import Link from '@/components/common/IntentLink';
import { Face } from '@/components/races/RaceRow';
import Button from '@/components/ui/Button';
import { Failed } from '@/components/ui/State';
import { teamVars } from '@/lib/color';
import { raceHref } from '@/lib/nav';
import { canWatch, resultTime } from '@/lib/races/find';
import { useRouter } from 'next/navigation';

/** The newest race: its first places, each gap marked as a gap. `rows` how many of them. */
export default function LastRace({ last, rows = 10 }) {
	const router = useRouter();
	if (!last) return <Failed what="the last race" onRetry={() => router.refresh()} />;
	const { race, result } = last;
	const href = canWatch(race) ? raceHref(race.year, race.round, 'replay') : `/races?season=${race.year}`;
	return (
		<div className="panel @container flex h-full flex-col p-5 md:p-6">
			<h3 className="text-lg leading-tight font-bold">
				<Link href={href} className="hover:underline">
					{race.race_name}
				</Link>
			</h3>
			<ol className="mt-4 flex flex-1 flex-col justify-between gap-1.5 @4xl:grid @4xl:grid-flow-col @4xl:grid-cols-2 @4xl:grid-rows-5 @4xl:gap-x-8">
				{(result ?? race.podium).slice(0, rows).map((driver, at) => (
					<li key={driver.name} style={teamVars(driver.color)} className={`flex items-center gap-3 rounded-xl ${at < 3 ? 'standing border border-white/18 px-2.5 py-2' : 'px-2.5'}`}>
						<span className={`w-6 shrink-0 text-center font-hero text-lg font-black tabular-nums ${at === 0 ? 'text-gold' : ''}`}>{driver.position ?? '–'}</span>
						{at < 3 ?
							<Face year={race.year} driver={driver} size={40} />
						:	<span aria-hidden className="h-5 w-1 shrink-0 rounded-full bg-[rgb(var(--l))]" />}
						<span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{driver.name}</span>
						<span className="shrink-0 text-[13px] text-white/85 tabular-nums">{driver.position ? resultTime(driver) : 'Out'}</span>
					</li>
				))}
			</ol>
			<div className="mt-5 flex flex-wrap gap-2">
				{canWatch(race) && (
					<Button look="glass" size="sm" href={href}>
						Watch it
					</Button>
				)}
				<Button look="quiet" size="sm" href={`/races?season=${race.year}`}>
					All races of {race.year}
				</Button>
			</div>
		</div>
	);
}
