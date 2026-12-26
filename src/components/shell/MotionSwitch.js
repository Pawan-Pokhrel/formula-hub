'use client';

import { setMotion, useMotion } from '@/lib/motion/motion';

/** "Motion: Full / Calm", saved on this device. Calm keeps colour and removes travel. */
export default function MotionSwitch({ className = '' }) {
	const { calm } = useMotion();
	return (
		<div role="group" aria-label="Motion" className={`flex items-center gap-3 text-sm ${className}`}>
			<span className="text-text-2">Motion</span>
			<div className="flex rounded-full border border-white/15 bg-white/5 p-1">
				{['full', 'calm'].map((value) => {
					const on = (value === 'calm') === calm;
					return (
						<button
							key={value}
							type="button"
							aria-pressed={on}
							onClick={() => setMotion(value)}
							className={`h-9 rounded-full px-4 max-sm:h-11 font-semibold capitalize transition-colors ${on ? 'bg-white text-black' : 'text-white/75 hover:text-white'}`}
						>
							{value}
						</button>
					);
				})}
			</div>
		</div>
	);
}
