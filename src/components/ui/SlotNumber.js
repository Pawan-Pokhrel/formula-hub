'use client';

import { useMotion } from '@/lib/motion/motion';

/**
 * A figure whose changed characters slide out and in (signature 2). The width never changes:
 * give it `width` in characters. `still` swaps at once, for fast playback.
 */
export default function SlotNumber({ children, width, still = false, className = '' }) {
	const { calm } = useMotion();
	const text = String(children ?? '–');
	const quiet = still || calm;
	return (
		<span className={`inline-flex justify-end overflow-hidden tabular-nums ${className}`} style={width ? { minWidth: `${width}ch` } : undefined}>
			<span className="sr-only">{text}</span>
			{[...text].map((character, i) => {
				const place = text.length - i; // count from the right, so 99 to 100 adds a slot in front
				return (
					<span key={quiet ? place : `${place}${character}`} aria-hidden className={quiet ? '' : 'slot-in'}>
						{character === ' ' ? '\u00a0' : character}
					</span>
				);
			})}
		</span>
	);
}
