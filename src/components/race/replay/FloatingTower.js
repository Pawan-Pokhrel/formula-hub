'use client';

import { useStored } from '@/lib/useStored';
import { useRef } from 'react';

const START = { x: 16, y: 88 };
const STEP = 24;

/** The order as a card over the map: drag it by its top edge, or move it with the arrow keys. */
export default function FloatingTower({ head, modes, onDock, onHide, children }) {
	const [place, setPlace] = useStored('fh-tower-place', START);
	const card = useRef(null);
	const drag = useRef(null);

	const inside = ({ x, y }) => {
		const stage = card.current.parentElement;
		return {
			x: Math.round(Math.max(8, Math.min(stage.clientWidth - card.current.offsetWidth - 8, x))),
			y: Math.round(Math.max(8, Math.min(stage.clientHeight - 120, y))),
		};
	};
	const drop = () => {
		if (!drag.current) return;
		drag.current = null;
		setPlace(inside({ x: card.current.offsetLeft, y: card.current.offsetTop }));
	};
	return (
		<section
			ref={card}
			aria-label="Order"
			className="absolute z-[5] flex max-h-[calc(100%-24px)] w-[264px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-black/85 shadow-[0_24px_70px_rgba(0,0,0,0.8)]"
			style={{ left: `clamp(8px, ${place.x}px, calc(100% - 272px))`, top: `clamp(8px, ${place.y}px, max(8px, calc(100% - 120px)))`, bottom: 12 }}
		>
			<div
				role="group"
				tabIndex={0}
				aria-label="Move the order with the arrow keys"
				onPointerDown={(event) => {
					if (event.target.closest('button')) return;
					event.currentTarget.setPointerCapture(event.pointerId);
					drag.current = { x: event.clientX - card.current.offsetLeft, y: event.clientY - card.current.offsetTop };
				}}
				onPointerMove={(event) => {
					if (!drag.current) return;
					const at = inside({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y });
					card.current.style.left = `${at.x}px`;
					card.current.style.top = `${at.y}px`;
				}}
				onPointerUp={drop}
				onPointerCancel={drop}
				onKeyDown={(event) => {
					const move = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[event.key];
					if (!move) return;
					event.preventDefault();
					setPlace(inside({ x: place.x + move[0], y: place.y + move[1] }));
				}}
				className="shrink-0 cursor-grab touch-none space-y-2 border-b border-white/12 px-3 py-2.5 active:cursor-grabbing"
			>
				<div className="flex items-center justify-between gap-2">
					{head}
					<span className="flex text-[13px] font-semibold text-text-2">
						<button type="button" onClick={onDock} className="h-8 rounded-lg px-2 hover:bg-white/10 hover:text-white">Dock</button>
						<button type="button" onClick={onHide} className="h-8 rounded-lg px-2 hover:bg-white/10 hover:text-white">Hide</button>
					</span>
				</div>
				{modes}
			</div>
			<div className="min-h-0 flex-1">{children}</div>
		</section>
	);
}
