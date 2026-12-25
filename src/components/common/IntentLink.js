'use client';

import Link from 'next/link';
import { useState } from 'react';

/**
 * The site's link. Next.js would download every page a visible link leads to; this waits
 * until the pointer, a finger or the keyboard is on the link, then fetches the whole page.
 */
export default function IntentLink({ onMouseEnter, onFocus, onTouchStart, ...props }) {
	const [wanted, setWanted] = useState(false);
	const onIntent = (handler) => (event) => {
		setWanted(true);
		handler?.(event);
	};
	return (
		<Link
			{...props}
			prefetch={wanted}
			onMouseEnter={onIntent(onMouseEnter)}
			onFocus={onIntent(onFocus)}
			onTouchStart={onIntent(onTouchStart)}
		/>
	);
}
