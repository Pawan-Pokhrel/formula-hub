'use client';

import { useMotion } from '@/lib/motion/motion';
import { useCallback, useEffect, useRef, useState } from 'react';

const NEAR = '300px';
const SEEN = 0.35;

/** Is this on the screen? `near` stays true once it was close, so what it loads is kept. */
function useOnScreen(box) {
	const [near, setNear] = useState(false);
	const [seen, setSeen] = useState(false);
	useEffect(() => {
		const close = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: NEAR });
		const here = new IntersectionObserver(([entry]) => setSeen(entry.intersectionRatio >= SEEN), { threshold: [0, SEEN] });
		close.observe(box.current);
		here.observe(box.current);
		return () => {
			close.disconnect();
			here.disconnect();
		};
	}, [box]);
	return { near, seen };
}

/**
 * One moment of a real race that plays by itself: loaded when it comes near the screen, moving
 * only while it is on it, and once, not in a loop. In calm mode it waits for Play.
 */
export function useClip(clip) {
	const box = useRef(null);
	const { near, seen } = useOnScreen(box);
	const { calm } = useMotion();
	const [state, setState] = useState({ phase: 'waiting' });
	const [attempt, setAttempt] = useState(0);
	// What this person pressed; until then the site decides.
	const [pressed, setPressed] = useState(null);

	useEffect(() => {
		if (!near) return undefined;
		const stop = new AbortController();
		const rest = new AbortController();
		let clock;
		(async () => {
			// The code that reads a race comes with the race, so it never delays the page.
			const [{ loadRace }, { createClock }] = await Promise.all([import('@/lib/race/load'), import('@/lib/race/clock')]);
			const loaded = await loadRace(clip.year, clip.round, { signal: AbortSignal.any([stop.signal, rest.signal]), start: clip.from });
			return { loaded, createClock };
		})().then(
			({ loaded, createClock }) => {
				if (stop.signal.aborted) return;
				// The moment lies in the part we have. The other parts are for the real replay.
				loaded.rest.catch(() => {});
				rest.abort();
				clock = createClock({ end: loaded.race.end, isLoaded: loaded.race.isLoaded });
				clock.setSpeed(clip.speed);
				clock.seek(clip.from);
				setState({ phase: 'ready', race: loaded.race, clock });
			},
			(error) => !stop.signal.aborted && setState({ phase: 'failed', error })
		);
		return () => {
			stop.abort();
			clock?.stop();
		};
	}, [near, clip, attempt]);

	const { clock } = state;
	const go = seen && (pressed ?? !calm);
	useEffect(() => {
		if (!clock) return;
		if (go && clock.time < clip.to) clock.play({ until: clip.to });
		else if (!go && clock.state.playing) clock.pause();
	}, [clock, go, clip]);

	const toggle = useCallback(() => {
		if (clock.state.playing) {
			setPressed(false);
			return;
		}
		if (clock.time >= clip.to) clock.seek(clip.from);
		setPressed(true);
		clock.play({ until: clip.to });
	}, [clock, clip]);

	return {
		...state,
		box,
		toggle,
		retry() {
			setState({ phase: 'waiting' });
			setAttempt((n) => n + 1);
		},
	};
}
