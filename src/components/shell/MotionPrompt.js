'use client';

import { setMotion } from '@/lib/motion/motion';
import { MOTION_KEY } from '@/lib/motion/script';
import { hidesFooter } from '@/lib/nav';
import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

const never = () => () => {};
function shouldAsk() {
	try {
		return matchMedia('(prefers-reduced-motion: reduce)').matches && !localStorage.getItem(MOTION_KEY);
	} catch {
		return false;
	}
}

/**
 * One line, once, for somebody whose system asks for less motion. It changes nothing by
 * itself: motion stays on until they choose.
 */
export default function MotionPrompt() {
	const ask = useSyncExternalStore(never, shouldAsk, () => false);
	const [answered, setAnswered] = useState(false);
	const path = usePathname() || '/';
	if (!ask || answered) return null;
	const answer = (value) => {
		setMotion(value);
		setAnswered(true);
	};
	return (
		<div role="region" aria-label="Motion" className={`fixed left-4 z-[60] flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#121216] py-2 pr-2 pl-4 text-sm shadow-[0_20px_50px_rgba(0,0,0,0.7)] max-sm:right-4 ${hidesFooter(path) ? 'bottom-40' : 'bottom-4'}`}>
			<p className="mr-2">Motion is on.</p>
			<button type="button" onClick={() => answer('calm')} className="h-10 rounded-xl bg-white px-4 font-semibold text-black">
				Switch to calm
			</button>
			<button type="button" onClick={() => answer('full')} className="h-10 rounded-xl px-3 font-semibold text-white/80 hover:bg-white/10">
				Keep it
			</button>
		</div>
	);
}
