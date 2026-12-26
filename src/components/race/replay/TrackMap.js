'use client';

import { getDriverFace } from '@/lib/drivers';
import { useMotion } from '@/lib/motion/motion';
import { createPainter } from '@/lib/race/painter';
import { CURRENT_SEASON } from '@/lib/teams';
import { useEffect, useRef, useState } from 'react';
import { useRace } from '../RaceProvider';

const REACH = { mouse: 16, touch: 28, pen: 20 };

/** The circuit with every car on it. Press a car to follow it. */
export default function TrackMap({ battle, follow, insets }) {
	const { replay: race, clock, car, choose } = useRace();
	const { calm } = useMotion();
	const box = useRef(null);
	const back = useRef(null);
	const front = useRef(null);
	const hits = useRef([]);
	const [painter, setPainter] = useState(null);

	useEffect(() => {
		const faces = {};
		let made = null;
		// Our photos are from 2026, and would put 2021's Hamilton in red.
		for (const code of race.year === CURRENT_SEASON ? race.cars : []) {
			const src = getDriverFace(code);
			if (!src) continue;
			faces[code] = Object.assign(new Image(), { src });
		}
		const font = getComputedStyle(document.body).fontFamily;
		made = createPainter({ back: back.current, front: front.current, race, faces, font, onHits: (found) => (hits.current = found) });
		const watcher = new ResizeObserver(([entry]) => made.resize(Math.round(entry.contentRect.width), Math.round(entry.contentRect.height)));
		watcher.observe(box.current);
		const stopPainting = clock.onPaint(made.draw);
		made.draw(clock.time);
		document.fonts?.ready.then(() => made.refresh());
		setPainter(made);
		return () => {
			watcher.disconnect();
			stopPainting();
			made.stop();
		};
	}, [race, clock]);

	const { top, right, bottom, left } = insets;
	const fighting = battle?.key ?? '';
	useEffect(() => {
		painter?.set({ car, battle: fighting ? { drivers: fighting.split('-') } : null, follow, calm, turn: true, insets: { top, right, bottom, left } });
	}, [painter, car, fighting, follow, calm, top, right, bottom, left]);

	const nearest = (event) => {
		const { left: x0, top: y0 } = box.current.getBoundingClientRect();
		const [x, y] = [event.clientX - x0, event.clientY - y0];
		let best = null;
		for (const hit of hits.current) {
			const far = Math.hypot(hit.x - x, hit.y - y);
			if (far < (REACH[event.pointerType] ?? 18) && (!best || far < best.far)) best = { car: hit.car, far };
		}
		return best?.car;
	};

	return (
		<div
			ref={box}
			role="img"
			aria-label={`Map of the circuit with ${race.cars.length} cars. The race order beside it lists the same cars.`}
			className="absolute inset-0"
			onPointerMove={(event) => event.pointerType === 'mouse' && (box.current.style.cursor = nearest(event) ? 'pointer' : '')}
			onClick={(event) => {
				const found = nearest(event.nativeEvent);
				if (found) choose(found);
			}}
		>
			<canvas ref={back} aria-hidden className="absolute inset-0 h-full w-full" />
			<canvas ref={front} aria-hidden className="absolute inset-0 h-full w-full" />
		</div>
	);
}
