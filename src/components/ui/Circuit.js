import { getCircuitDrawing, getCircuitOutline } from '@/lib/circuits';
import Image from 'next/image';

/**
 * A circuit's outline in the current text colour. With `draw`, a car's dot runs one lap and
 * pulls the bright line behind it, over an outline that is already there (signature 4).
 */
export default function Circuit({ race, title, draw = false, weight = 2, className = '' }) {
	const outline = getCircuitOutline(race);
	const label = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };
	if (!outline) {
		const picture = getCircuitDrawing(race);
		if (!picture) return null;
		return (
			<span className={`relative block ${className}`}>
				<Image src={picture} alt={title ?? ''} fill sizes="320px" className="object-contain brightness-0 invert" />
			</span>
		);
	}
	return (
		<svg viewBox="0 0 100 100" className={`circuit ${className}`} strokeWidth={weight} {...label}>
			{draw && <use href={`${outline}#line`} className="circuit-under" />}
			<use href={`${outline}#line`} className={draw ? 'circuit-line' : undefined} />
			{draw && <use href={`${outline}#line`} className="circuit-dot" strokeWidth={weight * 2.6} />}
		</svg>
	);
}
