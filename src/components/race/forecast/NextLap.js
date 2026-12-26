import SlotNumber from '@/components/ui/SlotNumber';
import TeamSurface from '@/components/ui/TeamSurface';
import { lapTime } from '@/lib/race/names';

const ROOM = 1.35; // the line shows this many times the likely range

/** The likely range as a line, with the model's guess, the simple one and the lap just driven. */
function Range({ guess, spread, last }) {
	const room = spread * ROOM;
	const at = (time) => Math.max(0, Math.min(100, ((time - guess + room) / (room * 2)) * 100));
	return (
		<div aria-hidden className="relative mt-5 h-12 max-w-xl">
			<span className="absolute inset-x-0 top-4 h-1.5 rounded-full bg-black/35" />
			<span className="absolute top-4 h-1.5 rounded-full bg-white/70" style={{ left: `${at(guess - spread)}%`, right: `${100 - at(guess + spread)}%` }} />
			<span className="absolute top-1.5 h-7 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_18px_rgb(255_255_255/0.8)]" style={{ left: '50%' }} />
			{last && <span className="absolute top-2.5 h-5 w-1 -translate-x-1/2 rounded-full bg-black transition-[left] duration-500 calm:duration-0" style={{ left: `${at(last)}%` }} />}
			<span className="absolute top-8 text-xs font-semibold tabular-nums" style={{ left: `${at(guess - spread)}%` }}>{lapTime(guess - spread, 1)}</span>
			<span className="absolute top-8 -translate-x-full text-xs font-semibold tabular-nums" style={{ left: `${at(guess + spread)}%` }}>{lapTime(guess + spread, 1)}</span>
		</div>
	);
}

const miss = (seconds) => (seconds < 0.05 ? 'spot on' : `${seconds.toFixed(1)} s off`);

/** Two guesses for the lap being driven: the model's, and simply the last lap again. */
export default function NextLap({ race, car, next, spread, warning, verdict, still, go }) {
	const driver = race.drivers[car];
	const [first] = driver.name.split(' ');
	const { guess, last } = next;
	return (
		<div className="grid gap-4 xl:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
			<TeamSurface color={driver.color} kind="plate" ghost={next.over ? null : next.lap} ghostClass="top-0 right-3 text-[180px] sm:text-[250px]" bodyClass="p-5 sm:p-7">
				<p className="font-script text-[24px] leading-none">{first}</p>
				<p className="font-hero text-lg leading-tight font-black uppercase">{driver.surname}</p>
				{guess ?
					<>
						<p className="mt-5 text-[15px] font-semibold">Lap {next.lap}, says the model</p>
						<p className="mt-1 font-hero text-[clamp(52px,8vw,120px)] leading-[0.95] font-black tracking-[-0.03em] tabular-nums [text-shadow:0_4px_24px_rgb(0_0_0/0.45)]">
							<SlotNumber still={still} className="justify-start!">{lapTime(guess, 1)}</SlotNumber>
						</p>
						{spread && (
							<>
								<Range guess={guess} spread={spread} last={last?.time} />
								<p className="mt-3 max-w-xl rounded-2xl bg-black/45 px-4 py-3 text-[15px] leading-relaxed">
									Nine in ten normal laps land between {lapTime(guess - spread, 1)} and {lapTime(guess + spread, 1)}. The black mark is the last lap. {warning}
								</p>
							</>
						)}
					</>
				:	<>
						<p className="mt-5 font-hero text-[clamp(28px,3.4vw,48px)] leading-[1.02] font-black uppercase">{next.out ? 'Out of the race' : next.over ? 'The race is run' : !last ? 'Lights out first' : next.odd ? 'No forecast' : 'Not yet'}</p>
						<p className="mt-3 max-w-xl text-[15px] text-white/90">
							{next.over ? `${driver.surname} has no lap left to predict. Go back to any lap to see what the model said then.` : next.odd ? 'The last lap was nothing like a normal one, and the model’s answer for this lap is one nobody could drive. It is back after a normal lap.' : 'The model looks at the last five laps, so its first forecast is for lap 6. Play the race, or go to a later lap.'}
						</p>
						{go && <div className="mt-4 [&>div]:text-white">{go}</div>}
					</>
				}
			</TeamSurface>
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
				<div className="panel p-5">
					<p className="text-[15px] font-semibold text-text-2">Same as last lap</p>
					<p className="mt-1 font-hero text-[clamp(34px,3.4vw,54px)] leading-none font-black tracking-[-0.02em] tabular-nums">
						<SlotNumber still={still} className="justify-start!">{last?.time && !next.over ? lapTime(last.time, 1) : '–'}</SlotNumber>
					</p>
					<p className="mt-2 text-[13px] text-text-2">The simplest guess there is. A model is only worth something when it beats this.</p>
				</div>
				<div className="panel p-5">
					{verdict ?
						<>
							<p className="text-[15px] font-semibold text-text-2">Lap {verdict.lap} came in at</p>
							<p className="mt-1 text-[28px] leading-none font-extrabold tabular-nums">{lapTime(verdict.time)}</p>
							<ul className="mt-3 space-y-1.5 text-[15px]">
								{[
									['The model', verdict.model, verdict.model < verdict.simple],
									['Same as before', verdict.simple, verdict.simple < verdict.model],
								].map(([who, off, better]) => (
									<li key={who} className="flex justify-between gap-3">
										<span className={better ? 'font-semibold' : 'text-text-2'}>{who}</span>
										<span className={`tabular-nums ${better ? 'font-bold text-emerald-300' : 'text-text-2'}`}>{miss(off)}</span>
									</li>
								))}
							</ul>
						</>
					:	<>
							<p className="text-[15px] font-semibold text-text-2">Last forecast</p>
							<p className="mt-2 text-[15px] text-text-2">When a lap is over you see here who was closer.</p>
						</>
					}
				</div>
			</div>
		</div>
	);
}
