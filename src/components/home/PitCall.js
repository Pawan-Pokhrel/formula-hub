'use client';

import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import { teamVars } from '@/lib/color';
import { raceHref } from '@/lib/nav';
import { getTeamColor } from '@/lib/teams';
import { useState } from 'react';
import { FaArrowRight } from 'react-icons/fa';

/** Spain 2021 at the end of lap 41, from the stored race; what follows is what happened. */
const HAM = getTeamColor('Mercedes', 2021);
const VER = getTeamColor('Red Bull', 2021);
const BOARD = [
	{ name: 'VER', place: 1, gap: 'Leads', tyres: '17 laps old', color: VER },
	{ name: 'HAM', place: 2, gap: '+0.9', tyres: '13 laps old', color: HAM },
];
const WALL = raceHref(2021, 4, 'strategy', { lap: 41, drivers: 'HAM' });
const ANSWERS = {
	box: { title: 'Mercedes did too, one lap later.', text: 'Hamilton came out third, 23 seconds behind Verstappen with 23 laps left. He passed him on lap 60 and won.' },
	stay: { title: 'Mercedes called him in on the next lap.', text: 'He came out third, 23 seconds behind Verstappen with 23 laps left. He passed him on lap 60 and won.' },
};

/** The question a pit wall has a minute for. Both answers show what the team really did. */
export default function PitCall() {
	const [call, setCall] = useState(null);
	const answer = ANSWERS[call];
	return (
		<section aria-labelledby="pit-call" style={teamVars(HAM)} className="pit-call relative isolate mt-12 overflow-hidden rounded-3xl border border-white/15 md:mt-16">
			<Circuit race="catalunya" weight={0.8} className="pointer-events-none absolute -top-10 left-[34%] -z-10 h-[460px] w-[460px] text-white/8 max-md:hidden" />
			<div className="grid items-center gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,470px)]">
				<div>
					<p className="text-sm font-semibold text-white/90">Spain 2021, on Hamilton’s pit wall</p>
					<h2 id="pit-call" className="mt-3 max-w-2xl text-[32px] leading-[1.04] font-bold tracking-[-0.02em] text-balance md:text-[52px]">
						Lap 41. Stay out, or box?
					</h2>
					<p className="mt-4 max-w-xl text-base text-pretty text-white/85">
						25 laps to go. Hamilton is within a second of Verstappen and can’t get past. A stop costs him 22 seconds in the pit lane.
					</p>
					<div className="mt-7 min-h-[150px]" aria-live="polite">
						{answer ?
							<div className="feed-in max-w-xl">
								<p className="text-xl font-bold">{answer.title}</p>
								<p className="mt-1.5 text-base text-white/90">{answer.text}</p>
								<div className="mt-5 flex flex-wrap gap-2.5">
									<Button look="red" href={WALL}>
										Try other laps <FaArrowRight aria-hidden className="text-xs" />
									</Button>
									<Button onClick={() => setCall(null)}>Ask me again</Button>
								</div>
							</div>
						:	<div className="flex flex-wrap gap-3">
								<button type="button" onClick={() => setCall('stay')} className="press h-16 min-w-36 rounded-2xl border border-white/35 bg-black/50 px-7 text-xl font-bold transition-colors hover:border-white hover:bg-black/70">
									Stay out
								</button>
								<button type="button" onClick={() => setCall('box')} className="press h-16 min-w-36 rounded-2xl bg-red px-7 text-xl font-bold shadow-[0_14px_40px_-12px_rgb(225_6_0/0.9)] transition-colors hover:bg-[#f31a13]">
									Box
								</button>
							</div>
						}
					</div>
				</div>
				<div className="pit-board rounded-2xl p-4 md:p-5">
					<p className="flex items-baseline justify-between px-1 pb-3">
						<span className="font-hero text-[34px] leading-none font-black text-[#ffe14d]">L41</span>
						<span className="text-[15px] font-semibold text-white/85">of 66</span>
					</p>
					<ul className="space-y-2">
						{BOARD.map((car) => (
							<li key={car.name} style={teamVars(car.color)} className="standing grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-xl border border-white/20 px-3 py-3 sm:gap-x-4 sm:px-4">
								<span className="font-hero text-[44px] leading-none font-black tabular-nums">{car.place}</span>
								<span>
									<span className="block font-hero text-2xl leading-tight font-black">{car.name}</span>
									<span className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-white/90 sm:text-sm">
										<span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-tyre-medium" /> Mediums, {car.tyres}
									</span>
								</span>
								<span className="font-hero text-xl font-black tabular-nums sm:text-2xl">{car.gap}</span>
							</li>
						))}
					</ul>
				</div>
			</div>
		</section>
	);
}
