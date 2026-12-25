'use client';

import { useEffect, useRef } from 'react';

/** A soft light that follows the mouse inside the card it stands in. One element, moved by CSS. */
export default function PointerLight() {
	const ref = useRef(null);
	useEffect(() => {
		const light = ref.current;
		const card = light.closest('.surface');
		if (!card) return undefined;
		const follow = (event) => {
			if (event.pointerType !== 'mouse') return;
			const box = light.parentElement.getBoundingClientRect();
			light.style.translate = `${event.clientX - box.left}px ${event.clientY - box.top}px`;
		};
		card.addEventListener('pointermove', follow, { passive: true });
		return () => card.removeEventListener('pointermove', follow);
	}, []);
	return <span ref={ref} aria-hidden className="surface-spot" />;
}
