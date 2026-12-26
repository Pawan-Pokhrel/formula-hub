'use client';

import { useStored } from '@/lib/useStored';
import { useRef } from 'react';
import { FaColumns, FaMinus, FaPlus, FaTimes } from 'react-icons/fa';

const EDGE = 12;
const SNAP = 28;
const STEP = 24;
/** "As far right as it goes", whatever the size of the window. */
export const RIGHT = 99_999;
export const BELOW_BUTTONS = 68;
const otherSide = (x) => (x === RIGHT ? EDGE : RIGHT);
/** Where a card stands, when the other card already holds the side it was left at. */
export const standsAt = (place, taken) => (place.x === taken ? { x: otherSide(taken), y: BELOW_BUTTONS } : place);
/** The room a card at the side of the map takes from it. */
export const coverOf = (width) => width + EDGE;

function Small({ label, onClick, children }) {
	return (
		<button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-lg text-xs text-white/70 hover:bg-white/12 hover:text-white">
			{children}
		</button>
	);
}

/** Minimise, dock and hide: the same three on the order and on the side panel. */
export function CardButtons({ name, small, onSmall, floating, onFloating, onHide }) {
	return (
		<span className="flex shrink-0">
			{onSmall && <Small label={small ? `Open the ${name}` : `Minimise the ${name}`} onClick={onSmall}>{small ? <FaPlus aria-hidden /> : <FaMinus aria-hidden />}</Small>}
			<Small label={floating ? `Dock the ${name} beside the map` : `Let the ${name} float over the map`} onClick={onFloating}><FaColumns aria-hidden className={floating ? '' : 'text-white'} /></Small>
			<Small label={`Hide the ${name}`} onClick={onHide}><FaTimes aria-hidden /></Small>
		</span>
	);
}

/**
 * A card over the map: drag it by its top edge, or move it with the arrow keys. Near a side it
 * clicks into place there, and the circuit makes room for it. `small` leaves only the top edge.
 * `taken` is the side the other card holds: two cards on one side would cover each other.
 */
export default function FloatingCard({ label, name, store, start, width, taken = null, small = false, head, children }) {
	const [left, setPlace] = useStored(store, start);
	const place = standsAt(left, taken);
	const card = useRef(null);
	const drag = useRef(null);

	const css = ({ x, y }) => ({ left: `clamp(${EDGE}px, ${x}px, max(${EDGE}px, calc(100% - ${width + EDGE}px)))`, top: `clamp(${EDGE}px, ${y}px, max(${EDGE}px, calc(100% - 120px)))` });
	const settle = (x, y, { snap = false } = {}) => {
		const stage = card.current.parentElement;
		const most = stage.clientWidth - width - EDGE;
		const next = {
			x: x <= EDGE + SNAP ? EDGE : x >= most - SNAP ? RIGHT : Math.round(x),
			y: snap && Math.abs(y - start.y) < 2 * SNAP + 4 ? start.y : Math.round(Math.max(EDGE, Math.min(stage.clientHeight - 120, y))),
		};
		if (next.x === taken) next.x = otherSide(taken);
		// The map's own buttons are in the top right corner.
		if (next.x === RIGHT) next.y = Math.max(BELOW_BUTTONS, next.y);
		Object.assign(card.current.style, css(next));
		setPlace(next);
	};
	const drop = () => {
		if (!drag.current) return;
		drag.current = null;
		settle(card.current.offsetLeft, card.current.offsetTop, { snap: true });
	};
	return (
		<section
			ref={card}
			aria-label={label}
			className="float-card absolute z-[5] flex flex-col overflow-hidden rounded-2xl border border-white/20"
			style={{ ...css(place), width, bottom: small ? undefined : EDGE }}
		>
			<div
				role="group"
				tabIndex={0}
				aria-label={`Move the ${name} with the arrow keys`}
				onPointerDown={(event) => {
					if (event.target.closest('button')) return;
					event.currentTarget.setPointerCapture(event.pointerId);
					drag.current = { x: event.clientX - card.current.offsetLeft, y: event.clientY - card.current.offsetTop };
				}}
				onPointerMove={(event) => {
					if (!drag.current) return;
					const stage = card.current.parentElement;
					card.current.style.left = `${Math.max(EDGE, Math.min(stage.clientWidth - width - EDGE, event.clientX - drag.current.x))}px`;
					card.current.style.top = `${Math.max(EDGE, Math.min(stage.clientHeight - 120, event.clientY - drag.current.y))}px`;
				}}
				onPointerUp={drop}
				onPointerCancel={drop}
				onKeyDown={(event) => {
					const move = { ArrowLeft: [-STEP - SNAP, 0], ArrowRight: [STEP + SNAP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[event.key];
					if (!move || event.target !== event.currentTarget) return;
					event.preventDefault();
					event.stopPropagation();
					settle(card.current.offsetLeft + move[0], card.current.offsetTop + move[1]);
				}}
				className={`shrink-0 cursor-grab touch-none space-y-2 px-3 py-2 active:cursor-grabbing ${small ? '' : 'border-b border-white/12'}`}
			>
				{head}
			</div>
			{!small && <div className="min-h-0 flex-1">{children}</div>}
		</section>
	);
}
