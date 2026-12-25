import { teamVars } from '@/lib/color';
import { getDriverFace, getDriverImagePath } from '@/lib/drivers';
import Image from 'next/image';

/**
 * A driver's head shot on their team's colour. Without a photo it shows their number or code,
 * so old seasons and the photo-free site look finished too. The name is always written beside it.
 */
export default function Photo({ code, number, color, size = 40, className = '' }) {
	const src = size <= 48 ? getDriverFace(code) : getDriverImagePath(code);
	return (
		<span
			aria-hidden
			className={`driver-photo relative grid shrink-0 place-items-center overflow-hidden rounded-xl font-hero font-black text-white ${className}`}
			style={{ ...teamVars(color), width: size, height: size, fontSize: size * 0.38 }}
		>
			{src ?
				<Image src={src} alt="" width={size} height={size} unoptimized={size <= 48} className="h-full w-full object-cover object-top" />
			:	(number ?? String(code || '–').slice(0, 3))}
		</span>
	);
}
