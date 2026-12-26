'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useSyncExternalStore } from 'react';

const CHANGED = 'fh:query';

function subscribe(tell) {
	addEventListener('popstate', tell);
	addEventListener(CHANGED, tell);
	return () => {
		removeEventListener('popstate', tell);
		removeEventListener(CHANGED, tell);
	};
}

/**
 * The part of the address after "?", for filters and choices. A page can still be prepared on
 * the server: it is drawn without them first, then with them. Put `data-reads-query` on what
 * changes: it stays invisible for that moment, instead of jumping.
 */
export function useQuery() {
	const text = useSyncExternalStore(subscribe, () => location.search, () => '');
	useEffect(() => {
		const frame = requestAnimationFrame(() => delete document.documentElement.dataset.query);
		return () => cancelAnimationFrame(frame);
	}, []);
	return useMemo(() => new URLSearchParams(text), [text]);
}

/**
 * For a page that links to itself with another "?": a link tells nobody that the address
 * changed. Goes inside a Suspense of its own, so the rest is still prepared on the server.
 */
export function AddressWatch() {
	const query = useSearchParams();
	useEffect(() => {
		dispatchEvent(new Event(CHANGED));
	}, [query]);
	return null;
}

/** Changes some of it without a new step for Back. An empty value removes the entry. */
export function setQuery(changes) {
	const url = new URL(location.href);
	for (const [key, value] of Object.entries(changes)) {
		if (value === null || value === undefined || value === '') url.searchParams.delete(key);
		else url.searchParams.set(key, value);
	}
	if (url.href === location.href) return;
	history.replaceState(null, '', url);
	dispatchEvent(new Event(CHANGED));
}
