'use client';

import { useAsk } from '@/components/profile/SessionGuard';
import { getHomeLayout, saveHomeLayout } from '@/lib/api/preferencesApi';
import { DEFAULT_LAYOUT, cleanLayout, moveBlock } from '@/lib/home/layout';
import toast from '@/lib/toast';
import { useStored } from '@/lib/useStored';
import { useEffect, useEffectEvent, useMemo, useRef } from 'react';

const SAVE_DELAY_MS = 600;

/**
 * The order and the hidden blocks. The account keeps them; this device remembers the last
 * answer, so the page doesn't rearrange itself while you look at it.
 */
export function useLayout() {
	const ask = useAsk();
	const [kept, setKept] = useStored('fh-home', DEFAULT_LAYOUT);
	const layout = useMemo(() => cleanLayout(kept), [kept]);
	const timer = useRef(null);
	const unsaved = useRef(null);

	useEffect(() => {
		let gone = false;
		getHomeLayout().then(
			// Something changed meanwhile: that is newer than this answer.
			(mine) => !gone && !unsaved.current && setKept(mine),
			() => {} // the remembered order will do
		);
		return () => {
			gone = true;
		};
	}, [setKept]);

	const send = () => {
		clearTimeout(timer.current);
		const next = unsaved.current;
		if (!next) return;
		ask(() => saveHomeLayout(next)).then(
			() => unsaved.current === next && (unsaved.current = null),
			(error) => toast.error(`This order is kept on this device only. ${error.message}`, { id: 'home-layout' })
		);
	};
	const leaving = useEffectEvent(send);
	useEffect(() => {
		const go = () => leaving();
		addEventListener('pagehide', go);
		return () => removeEventListener('pagehide', go);
	}, []);
	const change = (next) => {
		setKept(next);
		unsaved.current = next;
		clearTimeout(timer.current);
		timer.current = setTimeout(send, SAVE_DELAY_MS);
	};
	return {
		layout,
		move: (id, step) => change({ ...layout, order: moveBlock(layout.order, id, step) }),
		toggle: (id) => change({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((one) => one !== id) : [...layout.hidden, id] }),
		reset: () => change(DEFAULT_LAYOUT),
	};
}
