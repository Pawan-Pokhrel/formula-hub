import Link from '@/components/common/IntentLink';
import Flag from '@/components/ui/Flag';
import { getCountryCode } from '@/lib/circuits';
import { raceHref } from '@/lib/nav';
import { shortRace } from '@/lib/season';

export const LOOKS = {
	win: 'border-gold bg-gold text-black',
	podium: 'border-white/80 bg-white/90 text-black',
	points: 'border-white/20 bg-[rgb(var(--c)/0.42)]',
	finish: 'border-white/12 bg-white/6 text-white/85',
	out: 'border-red-400/60 bg-red-500/10 text-red-100',
	none: 'border-white/10 bg-white/3 text-white/70',
};

/**
 * A season as a line of rounds, each opening its race. `cell(race)` gives { look, big, small,
 * text, fill? }: `text` says it in words and `fill` (0 to 1) pours the team colour in from below.
 */
export default function RoundStrip({ year, races, cell }) {
	return (
		<ol className="season-strip grid gap-1.5" style={{ '--rounds': races.length }}>
			{races.map((race) => {
				const { look = 'none', big, small, text, fill } = race.done ? cell(race) : {};
				return (
					<li key={race.round} className="flex min-w-0 flex-col justify-end">
						<p aria-hidden className="mb-1.5 text-center text-[11px] leading-[1.15] tracking-[-0.02em] text-text-2">
							{shortRace(race.race_name)}
						</p>
						{race.done ?
							<Link
								href={raceHref(year, race.round)}
								title={text}
								className={`relative isolate flex h-[112px] flex-col items-center justify-between overflow-hidden rounded-xl border px-1 py-3 text-center transition-[filter,border-color] hover:border-white hover:brightness-110 ${LOOKS[look]}`}
							>
								{fill > 0 && <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 bg-[rgb(var(--c)/0.6)]" style={{ height: `${fill * 100}%` }} />}
								<span className="sr-only">{text}</span>
								<Flag code={getCountryCode(race.country)} />
								<span aria-hidden className="font-hero text-[22px] leading-none font-black tabular-nums">
									{big}
								</span>
								<span aria-hidden className="h-8 text-[11px] leading-4 font-medium tabular-nums">
									{small}
								</span>
							</Link>
						:	<div className="grid h-[112px] place-items-center rounded-xl border border-dashed border-white/15">
								<span className="sr-only">{race.race_name}: not run yet</span>
								<Flag code={getCountryCode(race.country)} className="opacity-50" />
							</div>
						}
					</li>
				);
			})}
		</ol>
	);
}
