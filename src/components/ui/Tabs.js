'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';

/**
 * A row of choices with the red marker sliding between them; the content changes at once.
 * `items` are { value, label, icon? }. As tabs (default) it names a `panel`; with
 * `as="choice"` it is a set of options, such as Drivers or Constructors.
 */
export default function Tabs({ label, items, value, onChange, panel, as = 'tabs', size = 'md', className = '' }) {
	const list = useRef(null);
	const id = useId();
	const [marker, setMarker] = useState(null);
	const isTabs = as === 'tabs';

	useLayoutEffect(() => {
		const measure = () => {
			const on = list.current?.querySelector('[data-on=true]');
			if (on) setMarker({ width: on.offsetWidth, translate: `${on.offsetLeft}px 0` });
		};
		measure();
		const watcher = new ResizeObserver(measure);
		watcher.observe(list.current);
		return () => watcher.disconnect();
	}, [value, items]);

	const onKeyDown = (event) => {
		const step = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[event.key];
		if (!step) return;
		event.preventDefault();
		const at = items.findIndex((item) => item.value === value);
		const next = Number.isFinite(step) ? (at + step + items.length) % items.length : step < 0 ? 0 : items.length - 1;
		onChange(items[next].value);
		list.current.querySelectorAll('button')[next].focus();
	};

	return (
		<div className={`max-w-full overflow-x-auto [scrollbar-width:none] ${className}`}>
			<div
				ref={list}
				role={isTabs ? 'tablist' : 'radiogroup'}
				aria-label={label}
				onKeyDown={onKeyDown}
				className="relative inline-flex w-max gap-1 rounded-2xl border border-white/12 bg-white/5 p-1"
			>
				{marker && (
					<span
						aria-hidden
						className="absolute top-1 bottom-1 left-0 rounded-xl bg-red shadow-[0_0_18px_rgba(225,6,0,0.45)] transition-[translate,width] duration-[530ms] ease-[var(--spring-tab)] calm:duration-0"
						style={marker}
					/>
				)}
				{items.map((item) => {
					const on = item.value === value;
					return (
						<button
							key={item.value}
							type="button"
							id={`${id}-${item.value}`}
							role={isTabs ? 'tab' : 'radio'}
							aria-selected={isTabs ? on : undefined}
							aria-checked={isTabs ? undefined : on}
							aria-controls={isTabs ? panel : undefined}
							data-on={on}
							tabIndex={on ? 0 : -1}
							onClick={() => onChange(item.value)}
							className={`relative inline-flex items-center justify-center gap-2 rounded-xl px-4 font-semibold whitespace-nowrap transition-colors ${
								size === 'sm' ? 'h-9 text-[13px]' : 'h-11 text-sm'
							} ${on ? `text-white ${marker ? '' : 'bg-red'}` : 'text-white/75 hover:bg-white/8 hover:text-white'}`}
						>
							{item.icon}
							{item.label}
						</button>
					);
				})}
			</div>
		</div>
	);
}
