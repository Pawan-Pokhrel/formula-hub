import Link from '@/components/common/IntentLink';
import { teamVars } from '@/lib/color';
import Image from 'next/image';
import PointerLight from './PointerLight';

/**
 * The site's team-coloured card. `kind` is "team" (cars), "driver" (a person on the right) or
 * "plate" (anything else that wears a team's colour). With `href` the whole card is a link and
 * answers the pointer; without it the card stays still.
 */
export default function TeamSurface({
	color,
	kind = 'team',
	ghost,
	ghostClass = '',
	href,
	className = '',
	bodyClass = '',
	style,
	children,
	...props
}) {
	const Card = href ? Link : 'div';
	return (
		<Card
			{...(href && { href })}
			{...props}
			className={`surface surface-${kind} ${href ? 'block' : ''} ${className}`}
			style={{ ...teamVars(color), ...style }}
		>
			<div className={`surface-body ${bodyClass}`}>
				<span aria-hidden className="surface-lamp" />
				{ghost !== undefined && ghost !== null && (
					<span aria-hidden className={`surface-ghost ${ghostClass}`}>
						{ghost}
					</span>
				)}
				<span aria-hidden className="surface-texture" />
				{href && kind !== 'team' && (
					<>
						<PointerLight />
						<span aria-hidden className="surface-sweep" />
					</>
				)}
				{children}
			</div>
		</Card>
	);
}

/** A car on a lit floor. `box` places it: the Tailwind classes for left, right, bottom, height. */
export function SurfaceCar({ src, box, reflection, floor = 'h-9', sizes, priority = false }) {
	if (!src) return null;
	return (
		<>
			<span aria-hidden className={`surface-floor ${floor}`} />
			<span aria-hidden className={`surface-reflection ${reflection}`}>
				<Image src={src} alt="" fill sizes={sizes} />
			</span>
			<span aria-hidden className={`surface-car ${box}`}>
				<Image src={src} alt="" fill sizes={sizes} priority={priority} />
				<span className="surface-shine" style={{ maskImage: `url("${src}")` }}>
					<PointerLight />
					<span className="surface-sweep" />
				</span>
			</span>
		</>
	);
}
