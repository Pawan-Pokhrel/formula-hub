import Photo from '@/components/ui/Photo';
import TeamSurface from '@/components/ui/TeamSurface';
import TyreRing from '@/components/ui/TyreRing';
import { callWords, percent } from '@/lib/race/calls';
import { ordinal } from '@/lib/race/names';

const BARS = [38, 62, 90, 54, 100, 72, 44, 84, 58, 96, 40, 70, 52, 88, 36, 66];

/** A voice on the radio: still when it has spoken, moving while it works. */
function Voice({ busy }) {
	return (
		<span aria-hidden className={`voice flex h-9 items-center gap-[3px] ${busy ? 'voice-on' : ''}`}>
			{BARS.map((height, i) => (
				<span key={i} className="w-[3px] rounded-full bg-white/70" style={{ height: `${height}%`, '--i': i }} />
			))}
		</span>
	);
}

/** The call: the largest thing on the page. */
export default function Call({ race, car, row, answer, error, busy, idle }) {
	const driver = race.drivers[car];
	const name = (id) => race.drivers[id]?.surname ?? id;
	const words = answer && callWords(answer, name);
	const [first] = driver.name.split(' ');
	const tyre = answer ? { compound: answer.model?.driver_tyres.compound, age: answer.model?.driver_tyres.age } : null;
	return (
		<TeamSurface color={driver.color} kind="plate" ghost={driver.number} ghostClass="top-0 right-4 text-[190px] sm:text-[260px]" bodyClass="grid gap-5 p-5 sm:p-7 xl:grid-cols-[minmax(0,1fr)_auto]">
			<div className="min-w-0">
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
					<Photo code={race.year === 2026 ? car : null} number={driver.number} color={driver.color} size={52} />
					<div>
						<p className="font-script text-[22px] leading-none">{first}</p>
						<p className="font-hero text-lg leading-tight font-black uppercase">{driver.surname}</p>
					</div>
					<Voice busy={busy} />
					{answer && (
						<p className="rounded-full border border-white/25 bg-black/40 px-3 py-1 text-[13px] font-semibold">
							After lap {answer.decision_lap}{answer.target && `, against ${name(answer.target)}`}
						</p>
					)}
				</div>
				<div aria-live="polite" className="mt-5">
					{error ?
						<>
							<p className="font-hero text-[clamp(28px,3.4vw,48px)] leading-[1.02] font-black uppercase">No answer</p>
							<p className="mt-3 max-w-2xl text-[15px] text-white/85">{error.message}</p>
						</>
					: words ?
						<>
							<p key={words.title} className="call-in font-hero text-[clamp(30px,4.2vw,64px)] leading-[0.98] font-black text-balance uppercase [text-shadow:0_4px_24px_rgb(0_0_0/0.45)]">{words.title}</p>
							{words.odds && (
								<p className="mt-3 text-[clamp(18px,1.7vw,24px)] leading-snug font-semibold">
									<span className="font-hero font-black tabular-nums">{percent(words.odds.share)}</span> {words.odds.text}
								</p>
							)}
							<p className="mt-4 max-w-3xl rounded-2xl bg-black/45 px-4 py-3 text-[15px] leading-relaxed">{words.reasons.join(' ')}</p>
						</>
					:	<>
							<p className="font-hero text-[clamp(28px,3.4vw,48px)] leading-[1.02] font-black uppercase">{busy ? 'Working it out' : idle.title}</p>
							<p className="mt-3 max-w-2xl text-[15px] text-white/85">{busy ? 'Simulating every plan from here to the flag.' : idle.text}</p>
						</>
					}
				</div>
			</div>
			<dl className="flex flex-wrap gap-2 self-end xl:max-w-44 xl:flex-col xl:items-stretch">
				{[
					['Place', row?.active ? ordinal(row.position) : 'Out'],
					...(tyre?.compound ? [['Tyres then', <TyreRing key="tyre" compound={tyre.compound} age={tyre.age} size={24} />]] : []),
				].map(([label, value]) => (
					<div key={label} className="flex min-w-28 items-center justify-between gap-4 rounded-xl border border-white/20 bg-black/45 px-3.5 py-2">
						<dt className="text-[13px] text-white/75">{label}</dt>
						<dd className="text-lg font-bold tabular-nums">{value}</dd>
					</div>
				))}
			</dl>
		</TeamSurface>
	);
}
