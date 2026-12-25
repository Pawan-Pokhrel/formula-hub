'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const arrived = new Set();

/**
 * Lets the cards inside roll or step in as they are first seen: each card needs
 * data-arrive="wait", or "go" for the one the page opens with, which starts without us.
 * Once per page and visit, so never again on Back.
 */
export default function Arrivals({ children, className, as: Box = 'div', ...props }) {
	const ref = useRef(null);
	const path = usePathname();
	const [seenBefore] = useState(() => arrived.has(path));

	useEffect(() => {
		if (seenBefore) return undefined;
		const cards = ref.current.querySelectorAll('[data-arrive=wait]');
		arrived.add(path);
		const watcher = new IntersectionObserver(
			(entries) => {
				let turn = 0;
				for (const { target, isIntersecting } of entries) {
					if (!isIntersecting) continue;
					target.style.setProperty('--delay', `${turn++ * 90}ms`);
					target.dataset.arrive = 'go';
					watcher.unobserve(target);
				}
			},
			{ threshold: 0.12 }
		);
		for (const card of cards) watcher.observe(card);
		// A card that a filter brings back later is simply there.
		const later = new MutationObserver((changes) => {
			for (const { addedNodes } of changes) {
				for (const node of addedNodes) if (node.dataset?.arrive) node.dataset.arrive = 'done';
			}
		});
		later.observe(ref.current, { childList: true, subtree: true });
		return () => {
			watcher.disconnect();
			later.disconnect();
		};
	}, [path, seenBefore]);

	return (
		<Box ref={ref} className={className} data-arrivals={seenBefore ? 'done' : 'first'} {...props}>
			{children}
		</Box>
	);
}
