'use client';

import { useEffect, useRef } from 'react';

const QUIET_MS = 250;

/**
 * Rows that trade places (signature 1). Each row has a fixed height and slides to its new slot,
 * the gaining one on top; the position tints green or red for a moment. `rows` are
 * { id, ... } in order and `children` draws one: (row, index). `gaps` leaves room above some
 * rows, { [index]: pixels }, for what `between` draws there: (index). A new `jump` says the
 * order changed because time did, so nobody gained a place.
 */
export default function Tower({ rows, rowHeight, label, still = false, jump, gaps, between, className = '', children }) {
	const list = useRef(null);
	const last = useRef({ order: new Map(), at: 0, jump });

	useEffect(() => {
		const before = last.current;
		const order = new Map(rows.map((row, i) => [row.id, i]));
		const now = performance.now();
		const quick = still || before.jump !== jump || now - before.at < QUIET_MS;
		let moved = false;
		for (const node of list.current.children) {
			if (!node.dataset.id) continue;
			const from = before.order.get(node.dataset.id);
			const to = order.get(node.dataset.id);
			if (from === undefined || from === to) continue;
			moved = true;
			node.style.zIndex = to < from ? 2 : 1;
			node.removeAttribute('data-move');
			if (quick) continue;
			void node.offsetWidth; // restart the tint when a car moves twice
			node.dataset.move = to < from ? 'up' : 'down';
		}
		last.current = { order, at: moved ? now : before.at, jump };
	}, [rows, still, jump]);

	// In a fixed order in the page, so React never moves a row and its slide is never cut short.
	const drawn = rows.map((row, index) => ({ row, index })).sort((a, b) => (a.row.id < b.row.id ? -1 : 1));
	const extra = (index) => (gaps ? Object.entries(gaps).reduce((sum, [at, room]) => sum + (Number(at) <= index ? room : 0), 0) : 0);
	return (
		<ol
			ref={list}
			aria-label={label}
			className={`tower relative ${className}`}
			data-still={still || undefined}
			style={{ height: rows.length * rowHeight + extra(rows.length) }}
		>
			{drawn.map(({ row, index }) => (
				<li
					key={row.id}
					data-id={row.id}
					aria-posinset={index + 1}
					aria-setsize={rows.length}
					className="tower-row absolute inset-x-0 top-0"
					style={{ height: rowHeight, translate: `0 ${index * rowHeight + extra(index)}px` }}
				>
					{children(row, index)}
				</li>
			))}
			{between &&
				Object.entries(gaps).map(([at, room]) => (
					<li key={`gap-${at}`} role="presentation" className="absolute inset-x-0" style={{ top: Number(at) * rowHeight + extra(Number(at)) - room, height: room }}>
						{between(Number(at))}
					</li>
				))}
		</ol>
	);
}
