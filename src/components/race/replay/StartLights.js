'use client';

import { isCalm } from '@/lib/motion/motion';
import { useEffect, useState } from 'react';
import { useRace } from '../RaceProvider';

const SHOWN_MS = 1500;
const seen = new Set();

/** Five lamps on, then out, the first time a race starts in a visit. The clock doesn't wait. */
export default function StartLights() {
	const { clock, year, round } = useRace();
	const [on, setOn] = useState(false);
	useEffect(() => {
		const id = `${year}-${round}`;
		let timer;
		const stop = clock.subscribe(() => {
			if (!clock.state.playing || clock.time > 1 || seen.has(id) || isCalm()) return;
			seen.add(id);
			setOn(true);
			timer = setTimeout(() => setOn(false), SHOWN_MS);
		});
		return () => {
			stop();
			clearTimeout(timer);
		};
	}, [clock, year, round]);
	if (!on) return null;
	return (
		<div aria-hidden className="start-lights pointer-events-none absolute inset-x-0 top-[30%] z-10 flex justify-center gap-3">
			{Array.from({ length: 5 }, (_, i) => (
				<span key={i} className="grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-[#0c0c0f] shadow-[0_10px_30px_rgba(0,0,0,0.8)] sm:h-18 sm:w-18">
					<span className="start-lamp h-10 w-10 rounded-full bg-red shadow-[0_0_34px_rgba(225,6,0,0.95)] sm:h-13 sm:w-13" style={{ animationDelay: `${i * 120}ms` }} />
				</span>
			))}
		</div>
	);
}
