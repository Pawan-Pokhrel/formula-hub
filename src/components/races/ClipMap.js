'use client';

import { getDriverFace } from '@/lib/drivers';
import { useMotion } from '@/lib/motion/motion';
import { createPainter } from '@/lib/race/painter';
import { CURRENT_SEASON } from '@/lib/teams';
import { useEffect, useRef } from 'react';

const INSETS = { top: 34, right: 34, bottom: 34, left: 34 };

/** The map of a race that plays inside a page. Loaded only once its race is there. */
export default function ClipMap({ race, clock, cars }) {
	const { calm } = useMotion();
	const box = useRef(null);
	const back = useRef(null);
	const front = useRef(null);
	useEffect(() => {
		const faces = {};
		// Our photos are from 2026, and would put 2021's Hamilton in red.
		for (const code of race.year === CURRENT_SEASON ? cars : []) {
			const src = getDriverFace(code);
			if (src) faces[code] = Object.assign(new Image(), { src });
		}
		const painter = createPainter({ back: back.current, front: front.current, race, faces, font: getComputedStyle(document.body).fontFamily, onHits: () => {} });
		painter.set({ car: cars[0], battle: { drivers: cars }, follow: false, calm, insets: INSETS });
		const watcher = new ResizeObserver(([entry]) => painter.resize(Math.round(entry.contentRect.width), Math.round(entry.contentRect.height)));
		watcher.observe(box.current);
		const stop = clock.onPaint(painter.draw);
		painter.draw(clock.time);
		document.fonts?.ready.then(() => painter.refresh());
		return () => {
			watcher.disconnect();
			stop();
			painter.stop();
		};
	}, [race, clock, cars, calm]);
	return (
		<div ref={box} role="img" aria-label={`Map of the circuit with ${race.cars.length} cars moving as they did in the race`} className="absolute inset-0">
			<canvas ref={back} aria-hidden className="absolute inset-0 h-full w-full" />
			<canvas ref={front} aria-hidden className="absolute inset-0 h-full w-full" />
		</div>
	);
}
