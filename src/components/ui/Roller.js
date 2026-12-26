'use client';

import Link from '@/components/common/IntentLink';
import { glideTo } from '@/lib/motion/motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const DRAG_PX = 6;
const DIM = ['', 'opacity-85 scale-95', 'opacity-75 scale-90'];

const middle = (node) => node.offsetLeft + node.offsetWidth / 2;

/**
 * A strip of pages with the current one in the middle, such as all drivers. A click, Enter or a
 * finished drag opens one; scrolling only looks around. One Tab stop, then the arrow keys.
 * `items` are { id, href, label, color, logo?, meta? }.
 */
export default function Roller({ items, activeId, label }) {
	const router = useRouter();
	const strip = useRef(null);
	const drag = useRef(null);
	const stop = useRef(() => {});
	const active = Math.max(0, items.findIndex((item) => item.id === activeId));
	const [centre, setCentre] = useState(active);

	const links = () => [...strip.current.querySelectorAll('a')];
	const place = (index, glide = true) => {
		const box = strip.current;
		const left = middle(links()[index]) - box.clientWidth / 2;
		stop.current();
		if (glide) stop.current = glideTo(box, left);
		else box.scrollLeft = left;
	};
	const nearest = () => {
		const at = strip.current.scrollLeft + strip.current.clientWidth / 2;
		const away = links().map((node) => Math.abs(middle(node) - at));
		return away.indexOf(Math.min(...away));
	};

	useEffect(() => {
		const box = strip.current;
		const centreActive = () => {
			const node = box.querySelectorAll('a')[active];
			if (node) box.scrollLeft = middle(node) - box.clientWidth / 2;
		};
		centreActive();
		const watcher = new ResizeObserver(centreActive);
		watcher.observe(box);
		return () => watcher.disconnect();
	}, [active]);

	const onKeyDown = (event) => {
		const at = links().indexOf(document.activeElement);
		const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[event.key];
		if (at < 0 || to === undefined) return;
		event.preventDefault();
		const index = Math.max(0, Math.min(items.length - 1, to));
		links()[index].focus({ preventScroll: true });
		setCentre(index);
		place(index);
	};

	// Touch scrolls the strip by itself, and a tap arrives as a click.
	const onPointerDown = (event) => {
		if (event.pointerType === 'touch' || event.button !== 0) return;
		stop.current();
		drag.current = { x: event.clientX, left: strip.current.scrollLeft, moved: false };
	};
	const onPointerMove = (event) => {
		const from = drag.current;
		if (!from) return;
		const by = event.clientX - from.x;
		if (!from.moved) {
			if (Math.abs(by) <= DRAG_PX) return;
			from.moved = true;
			strip.current.style.scrollSnapType = 'none';
			strip.current.setPointerCapture(event.pointerId);
		}
		strip.current.scrollLeft = from.left - by;
	};
	const endDrag = (open) => {
		const from = drag.current;
		if (!from?.moved) {
			drag.current = null;
			return;
		}
		strip.current.style.scrollSnapType = '';
		const index = nearest();
		place(index);
		// The browser sends a click right after a drag; it must not open what it lands on.
		setTimeout(() => {
			drag.current = null;
		}, 0);
		if (open && index !== active) router.push(items[index].href);
	};

	if (!items.length) return null;
	return (
		<nav aria-label={label} className="panel relative overflow-hidden rounded-2xl py-2.5">
			<span aria-hidden className="absolute inset-y-2 left-1/2 w-px bg-white/25" />
			<div
				ref={strip}
				onScroll={() => setCentre(nearest())}
				onKeyDown={onKeyDown}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={() => endDrag(true)}
				onPointerCancel={() => endDrag(false)}
				onDragStart={(event) => event.preventDefault()}
				className="flex cursor-grab touch-pan-x snap-x snap-mandatory items-center gap-2.5 overflow-x-auto select-none [mask-image:linear-gradient(90deg,transparent,#000_70px,#000_calc(100%-70px),transparent)] [scrollbar-width:none] active:cursor-grabbing"
			>
				<span aria-hidden className="w-[calc(50%-100px)] shrink-0" />
				{items.map((item, index) => {
					const lit = index === centre || index === active;
					return (
						<Link
							key={item.id}
							href={item.href}
							aria-current={index === active ? 'page' : undefined}
							tabIndex={index === active ? 0 : -1}
							onClick={(event) => {
								if (drag.current?.moved || index === active) event.preventDefault();
								else place(index);
							}}
							className={`flex h-11 w-[200px] shrink-0 snap-center items-center justify-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-[scale,opacity,border-color] duration-150 ${
								lit ? 'border-white/70 text-white' : `border-white/20 bg-black/40 text-white ${DIM[Math.min(2, Math.abs(index - centre))]}`
							}`}
							style={lit ? { background: `linear-gradient(120deg, ${item.color}80, ${item.color}30), #0b0b0d` } : undefined}
						>
							{item.logo ?
								<Image src={item.logo} alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain" />
							:	<span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color }} />}
							<span className="truncate">{item.label}</span>
							{item.meta && <span className="text-xs text-white/75">{item.meta}</span>}
						</Link>
					);
				})}
				<span aria-hidden className="w-[calc(50%-100px)] shrink-0" />
			</div>
		</nav>
	);
}
