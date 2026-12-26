import { updateMyFavorites } from '@/lib/api/preferencesApi';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from '@/lib/toast';

const SAVE_DELAY_MS = 700;

/** Adds or removes one favourite. Returns the same list when it is full. */
export function toggleFavorite(list, item, limit) {
	if (list.includes(item)) return list.filter((other) => other !== item);
	return list.length >= limit ? list : [...list, item];
}

/**
 * Saves favourites to the account, only after the person changed something and only if
 * the account's own list was loaded. Saving over a list that failed to load would wipe it.
 */
export function useFavoriteSaver(update = updateMyFavorites) {
	const [saving, setSaving] = useState(false);
	const loadedRef = useRef(false);
	const pendingRef = useRef(null);
	const timerRef = useRef(null);

	const saver = useMemo(() => {
		const send = async () => {
			clearTimeout(timerRef.current);
			const favorites = pendingRef.current;
			if (!favorites) return;
			pendingRef.current = null;
			try {
				await update(favorites);
			} catch {
				toast.error('Your favourites could not be saved. Please try again.', { id: 'favorites' });
			} finally {
				if (!pendingRef.current) setSaving(false);
			}
		};
		return {
			send,
			/** Call when the account's list has loaded (true) or failed to (false). */
			setLoaded(loaded) {
				loadedRef.current = loaded;
			},
			save(favorites) {
				if (!loadedRef.current) {
					toast.error(
						'Your saved favourites have not loaded, so this change is not saved. Reload the page to try again.',
						{ id: 'favorites' }
					);
					return;
				}
				pendingRef.current = favorites;
				setSaving(true);
				clearTimeout(timerRef.current);
				timerRef.current = setTimeout(send, SAVE_DELAY_MS);
			},
		};
	}, [update]);

	// Leaving the page or closing it right after a change still saves it.
	useEffect(() => {
		addEventListener('pagehide', saver.send);
		return () => {
			removeEventListener('pagehide', saver.send);
			saver.send();
		};
	}, [saver]);

	return { saving, saveFavorites: saver.save, setFavoritesLoaded: saver.setLoaded };
}
