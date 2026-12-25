'use client';

import { useSyncExternalStore } from 'react';
import { MOTION_KEY } from './script';

/**
 * The site's own motion switch. "full" unless this person chose "calm"; the setting in
 * Windows or macOS never decides.
 */
const listeners = new Set();

export const isCalm = () =>
	typeof document !== 'undefined' && document.documentElement.dataset.motion === 'calm';

export function setMotion(value) {
	document.documentElement.dataset.motion = value;
	try {
		localStorage.setItem(MOTION_KEY, value);
	} catch {
		// Private mode: the choice lasts until the page closes.
	}
	for (const tell of listeners) tell();
}

function subscribe(tell) {
	listeners.add(tell);
	return () => listeners.delete(tell);
}

/** { calm, full } for charts, canvases and anything else that CSS can't reach. */
export function useMotion() {
	const calm = useSyncExternalStore(subscribe, isCalm, () => false);
	return { calm, full: !calm };
}

const easeOut = (t) => 1 - (1 - t) ** 4;

/**
 * Scrolls an element sideways ourselves. The browser's own smooth scrolling is switched off
 * by the Windows animation setting, without telling the page. Returns a function that stops it.
 */
export function glideTo(element, left, duration = 260) {
	const from = element.scrollLeft;
	const target = Math.max(0, Math.min(left, element.scrollWidth - element.clientWidth));
	if (isCalm() || Math.abs(target - from) < 2) {
		element.scrollLeft = target;
		return () => {};
	}
	// Scroll snapping would pull every step back to the nearest item.
	const snap = element.style.scrollSnapType;
	element.style.scrollSnapType = 'none';
	const end = () => {
		cancelAnimationFrame(frame);
		element.style.scrollSnapType = snap;
	};
	let frame;
	const start = performance.now();
	const step = (now) => {
		const t = Math.min(1, (now - start) / duration);
		element.scrollLeft = from + (target - from) * easeOut(t);
		if (t < 1) frame = requestAnimationFrame(step);
		else end();
	};
	frame = requestAnimationFrame(step);
	return end;
}
