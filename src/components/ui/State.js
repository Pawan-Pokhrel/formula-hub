'use client';

import { useEffect, useState } from 'react';
import { FaFlagCheckered, FaRedo } from 'react-icons/fa';
import Button from './Button';

/** Nothing to show, and what to do next. One true sentence, never a zero. */
export function Empty({ title, children, action, className = '' }) {
	return (
		<div className={`panel grid place-items-center gap-3 px-6 py-12 text-center ${className}`}>
			<FaFlagCheckered aria-hidden className="text-2xl text-white/35" />
			<p className="text-lg font-semibold">{title}</p>
			{children && <p className="max-w-md text-[15px] text-text-2">{children}</p>}
			{action}
		</div>
	);
}

/** Something could not be loaded: what it was, and a way to try again. */
export function Failed({ what, error, onRetry, className = '' }) {
	return (
		<div role="alert" className={`panel grid place-items-center gap-4 px-6 py-10 text-center ${className}`}>
			<p className="max-w-lg text-[15px]">
				<span className="font-semibold">Couldn’t load {what}.</span>{' '}
				<span className="text-text-2">{error?.message ?? 'Check your connection and try again.'}</span>
			</p>
			{onRetry && (
				<Button look="red" onClick={onRetry}>
					<FaRedo aria-hidden /> Try again
				</Button>
			)}
		</div>
	);
}

/** Still blocks the size of what is coming, shown only when it takes a moment. No shimmer. */
export function Slots({ label = 'Loading', children, className = '' }) {
	const [late, setLate] = useState(false);
	useEffect(() => {
		const timer = setTimeout(() => setLate(true), 150);
		return () => clearTimeout(timer);
	}, []);
	return (
		<div role="status" aria-label={label} className={`transition-opacity duration-200 ${late ? '' : 'opacity-0'} ${className}`}>
			{children}
		</div>
	);
}

export function Slot({ className = '', style }) {
	return <span aria-hidden className={`block rounded-xl bg-white/6 ${className}`} style={style} />;
}
