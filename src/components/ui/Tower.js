'use client';

import { useEffect, useRef, useState } from 'react';

const QUIET_MS = 250;
const AT_REST_MS = 1000; // longer than a slide and its tint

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
	const places = rows.map((row) => row.id).join(' ');
	const [read, setRead] = useState(places);

	useEffect(() => {
		const before = last.current;
		const order = new Map(rows.map((row, i) => [row.id, i]));
		const now = performance.now();
		const quick = still || before.jump !== jump || now - before.at < QUIET_MS;
		let moved = false;
		for (const node of list.current.children) {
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

	// Moving a row in the page would cut its slide short and take the focus out of it. So Tab and
	// screen readers get the new order once the rows are at rest and nobody is in the list.
	useEffect(() => {
		if (still || read === places) return undefined;
		const timer = setTimeout(() => {
			if (list.current.contains(document.activeElement)) return;
			for (const node of list.current.children) node.removeAttribute('data-move');
			setRead(places);
		}, AT_REST_MS);
		return () => clearTimeout(timer);
	}, [places, read, still]);
	const order = new Map(read.split(' ').map((id, i) => [id, i]));
	const drawn = rows.map((row, index) => ({ row, index })).sort((a, b) => (order.get(String(a.row.id)) ?? 99) - (order.get(String(b.row.id)) ?? 99));
	const extra = (index) => (gaps ? Object.entries(gaps).reduce((sum, [at, room]) => sum + (Number(at) <= index ? room : 0), 0) : 0);
	return (
		<div className={`tower relative ${className}`} data-still={still || undefined} style={{ height: rows.length * rowHeight + extra(rows.length) }}>
			<ol ref={list} aria-label={label}>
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
			</ol>
			{between &&
				Object.entries(gaps).map(([at, room]) => (
					<div key={`gap-${at}`} className="absolute inset-x-0" style={{ top: Number(at) * rowHeight + extra(Number(at)) - room, height: room }}>
						{between(Number(at))}
					</div>
				))}
		</div>
	);
}
