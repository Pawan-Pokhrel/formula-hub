'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Whether a media query holds. False on the server. */
export function useMedia(query) {
	const subscribe = useCallback(
		(tell) => {
			const list = matchMedia(query);
			list.addEventListener('change', tell);
			return () => list.removeEventListener('change', tell);
		},
		[query]
	);
	return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}
