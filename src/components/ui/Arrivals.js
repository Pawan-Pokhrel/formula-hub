'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const arrived = new Set();

/**
 * Lets the cards inside roll or step in as they are first seen: each card needs
 * data-arrive="wait", or "go" for the one the page opens with, which starts without us.
 * Once per page and visit, so never again on Back. A card with `data-who` that takes another's
 * place later is marked "swap", or "moved" when the same one
 * was on the other `data-side` a moment ago.
 */
export default function Arrivals({ children, className, as: Box = 'div', ...props }) {
	const ref = useRef(null);
	const path = usePathname();
	const [seenBefore] = useState(() => arrived.has(path));

	useEffect(() => {
		const cards = seenBefore ? [] : ref.current.querySelectorAll('[data-arrive=wait]');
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
			const cardsIn = (list) => changes.flatMap((change) => [...change[list]]).flatMap((node) => (node.querySelectorAll ? [node, ...node.querySelectorAll('[data-who]')] : []));
			const gone = new Map(cardsIn('removedNodes').map(({ dataset }) => [dataset.who, dataset.side]));
			for (const { dataset } of cardsIn('addedNodes')) {
				if (dataset.arrive) dataset.arrive = !dataset.who || gone.get(dataset.who) === dataset.side ? 'done' : gone.has(dataset.who) ? 'moved' : 'swap';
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
