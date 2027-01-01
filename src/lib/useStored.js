'use client';

import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Set();
const cache = new Map();

function read(key, fallback) {
	if (cache.has(key)) return cache.get(key);
	let value = fallback;
	try {
		const text = localStorage.getItem(key);
		if (text !== null) value = JSON.parse(text);
	} catch {
		// Private mode or an old value: use the default.
	}
	cache.set(key, value);
	return value;
}

/** Back to the default, here and on this device. */
export function forget(key) {
	cache.delete(key);
	try {
		localStorage.removeItem(key);
	} catch {
		// Nothing was kept.
	}
	for (const tell of listeners) tell();
}

/** A small choice kept on this device: [value, set]. `fallback` must not be made anew each time. */
export function useStored(key, fallback) {
	const value = useSyncExternalStore(
		(tell) => {
			listeners.add(tell);
			return () => listeners.delete(tell);
		},
		() => read(key, fallback),
		() => fallback
	);
	const set = useCallback(
		(next) => {
			cache.set(key, typeof next === 'function' ? next(read(key, fallback)) : next);
			try {
				localStorage.setItem(key, JSON.stringify(cache.get(key)));
			} catch {
				// It still lasts until the page closes.
			}
			for (const tell of listeners) tell();
		},
		[key, fallback]
	);
	return [value, set];
}
