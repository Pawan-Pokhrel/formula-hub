'use client';

import Image from 'next/image';
import { useState } from 'react';

/** Somebody's profile picture. Shows `fallback` if it can't be loaded, so nobody sees a broken one. */
export default function AvatarImage({ src, alt = '', className = '', sizes = '80px', fallback = null }) {
	const [broken, setBroken] = useState(null);
	if (!src || broken === src) return fallback;
	return (
		<Image src={src} alt={alt} fill sizes={sizes} unoptimized referrerPolicy="no-referrer" onError={() => setBroken(src)} className={className} />
	);
}
