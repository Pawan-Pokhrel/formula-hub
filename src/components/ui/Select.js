'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { FaChevronDown } from 'react-icons/fa';

const TYPE_AHEAD_MS = 700;

/**
 * The site's one dropdown. Works like the browser's own: arrows, Home, End, Enter, Escape and
 * typing the first letters. `options` are { value, label, icon?, note?, disabled? }.
 */
export default function Select({
	label,
	hideLabel = false,
	value,
	options,
	onChange,
	placeholder = 'Choose',
	disabled = false,
	className = '',
}) {
	const id = useId();
	const box = useRef(null);
	const typed = useRef({ text: '', at: 0 });
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const chosen = options.findIndex((option) => option.value === value);
	const shown = options[chosen];

	useEffect(() => {
		if (!open) return undefined;
		const close = (event) => {
			if (!box.current?.contains(event.target)) setOpen(false);
		};
		document.addEventListener('pointerdown', close);
		return () => document.removeEventListener('pointerdown', close);
	}, [open]);

	useEffect(() => {
		if (open && active >= 0) {
			document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
		}
	}, [open, active, id]);

	const show = () => {
		setActive(chosen >= 0 ? chosen : options.findIndex((option) => !option.disabled));
		setOpen(true);
	};
	const pick = (index) => {
		const option = options[index];
		if (!option || option.disabled) return;
		setOpen(false);
		if (option.value !== value) onChange(option.value);
	};
	const move = (from, step) => {
		for (let i = from + step; i >= 0 && i < options.length; i += step) {
			if (!options[i].disabled) return setActive(i);
		}
		return undefined;
	};
	const jumpTo = (letter) => {
		const now = Date.now();
		const text = now - typed.current.at < TYPE_AHEAD_MS ? typed.current.text + letter : letter;
		typed.current = { text, at: now };
		const same = [...text].every((l) => l === text[0]);
		const start = same || text.length === 1 ? active + 1 : active;
		const order = options.map((_, i) => (i + Math.max(start, 0)) % options.length);
		const wanted = same ? text[0] : text;
		const found = order.find((i) => options[i].label.toLowerCase().startsWith(wanted));
		if (found !== undefined) setActive(found);
	};

	const onKeyDown = (event) => {
		const { key } = event;
		if (!open) {
			if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
				event.preventDefault();
				show();
			}
			return;
		}
		if (key === 'Escape') {
			event.stopPropagation();
			setOpen(false);
		} else if (key === 'Tab') setOpen(false);
		else if (key === 'ArrowDown') move(active, 1);
		else if (key === 'ArrowUp') move(active, -1);
		else if (key === 'Home') move(-1, 1);
		else if (key === 'End') move(options.length, -1);
		else if (key === 'Enter' || (key === ' ' && Date.now() - typed.current.at > TYPE_AHEAD_MS)) pick(active);
		else if (key.length === 1 && !event.ctrlKey && !event.metaKey) jumpTo(key.toLowerCase());
		else return;
		if (key !== 'Tab') event.preventDefault();
	};

	return (
		<div ref={box} className={`relative min-w-0 ${className}`}>
			<span id={`${id}-label`} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-[13px] font-medium text-text-2'}>
				{label}
			</span>
			<button
				type="button"
				role="combobox"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={`${id}-list`}
				aria-labelledby={`${id}-label ${id}-value`}
				aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
				disabled={disabled}
				onClick={() => (open ? setOpen(false) : show())}
				onKeyDown={onKeyDown}
				className={`flex h-12 w-full items-center gap-3 rounded-xl border bg-white/6 px-4 text-left text-[15px] text-white transition-colors hover:border-white/30 hover:bg-white/10 disabled:opacity-50 ${open ? 'border-white/40' : 'border-white/12'}`}
			>
				{shown?.icon}
				<span id={`${id}-value`} className={`min-w-0 flex-1 truncate ${shown ? 'font-medium' : 'text-text-2'}`}>
					{shown?.label ?? placeholder}
				</span>
				{shown?.note && <span className="shrink-0 text-[13px] text-text-2">{shown.note}</span>}
				<FaChevronDown
					aria-hidden
					className={`shrink-0 text-xs text-white/60 transition-[rotate] duration-200 ${open ? 'rotate-180' : ''}`}
				/>
			</button>
			{open && (
				<ul
					id={`${id}-list`}
					role="listbox"
					aria-labelledby={`${id}-label`}
					className="menu-in absolute z-40 mt-2 max-h-80 w-full min-w-max overflow-y-auto rounded-2xl border border-white/15 bg-[#121216] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
				>
					{options.length === 0 && <li className="px-3 py-2.5 text-sm text-text-2">Nothing to choose from.</li>}
					{options.map((option, index) => (
						<li
							key={option.value}
							id={`${id}-${index}`}
							role="option"
							aria-selected={index === chosen}
							aria-disabled={option.disabled || undefined}
							onPointerMove={() => !option.disabled && setActive(index)}
							onClick={() => pick(index)}
							className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] ${
								option.disabled ? 'cursor-not-allowed text-white/40'
								: index === active ? 'bg-white/12 text-white'
								: 'text-white/85'
							}`}
						>
							<span aria-hidden className={`h-5 w-1 shrink-0 rounded-full ${index === chosen ? 'bg-red' : ''}`} />
							{option.icon}
							<span className="flex-1 whitespace-nowrap">{option.label}</span>
							{option.note && <span className="text-[13px] text-text-2">{option.note}</span>}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
