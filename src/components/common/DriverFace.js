import Image from 'next/image';
import { getDriverFace } from '@/lib/drivers';

/** Small round or square face, up to 48 px. Fills its box; the code stands in for a missing photo. */
export default function DriverFace({ code }) {
	const src = getDriverFace(code);
	if (!src) {
		return (
			<span className="absolute inset-0 grid place-items-center text-[9px] font-black text-gray-300">
				{code}
			</span>
		);
	}
	// Made at exactly this size by scripts/images.mjs, so there is nothing to resize.
	return <Image src={src} alt="" fill unoptimized className="object-cover object-top" />;
}
