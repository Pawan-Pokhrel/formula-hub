import Link from '@/components/common/IntentLink';
import { comparisonHref, placeText } from '@/lib/compare/compare';
import { shortRace } from '@/lib/season';

/**
 * Every round as a small duel: the first side's finish above, the second side's below, and the
 * better half lit in its colour. Each opens that race alone.
 */
export default function DuelStrip({ races, list, choice, names, colors }) {
	const byRound = new Map(list.map((duel) => [duel.round, duel]));
	const half = (item, lit, color) => (
		<span className={`relative grid h-[46px] place-items-center font-hero text-lg leading-none font-black tabular-nums ${lit ? 'text-white' : 'text-white/55'}`}>
			{lit && <span className="absolute inset-0 opacity-45" style={{ background: color }} />}
			{lit && <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} />}
			<span className="relative">{placeText(item).replace('P', '')}</span>
		</span>
	);
	return (
		<ol className="season-strip grid gap-1.5" style={{ '--rounds': races.length }}>
			{races.map((race) => {
				const duel = byRound.get(race.round);
				const here = choice.round === race.round;
				const label = <p className="mb-1.5 text-center text-[11px] leading-[1.15] tracking-[-0.02em] text-text-2">{shortRace(race.race_name)}</p>;
				if (!duel) {
					return (
						<li key={race.round} className="flex min-w-0 flex-col justify-end">
							{label}
							<div className="grid h-[94px] place-items-center rounded-xl border border-dashed border-white/15 text-white/60">
								<span aria-hidden>–</span>
								<span className="sr-only">{race.done ? 'they were not both in this race' : 'not run yet'}</span>
							</div>
						</li>
					);
				}
				return (
					<li key={race.round} className="flex min-w-0 flex-col justify-end">
						<div aria-hidden>{label}</div>
						<Link
							href={comparisonHref({ ...choice, round: here ? null : race.round })}
							scroll={false}
							replace
							aria-current={here || undefined}
							className={`block overflow-hidden rounded-xl border bg-white/5 transition-colors hover:border-white ${here ? 'border-white shadow-[0_0_0_2px_#fff]' : 'border-white/15'}`}
						>
							<span className="sr-only">
								{race.race_name}: {names[0]} {placeText(duel.a)}, {names[1]} {placeText(duel.b)}
							</span>
							<span aria-hidden className="block divide-y divide-white/15">
								{half(duel.a, duel.race === 0, colors[0])}
								{half(duel.b, duel.race === 1, colors[1])}
							</span>
						</Link>
					</li>
				);
			})}
		</ol>
	);
}
