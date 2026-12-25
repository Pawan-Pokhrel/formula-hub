'use client';

import { dismissToast, toastStore } from '@/lib/toast';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FaCheck, FaExclamation, FaInfo, FaTimes } from 'react-icons/fa';

const NONE = [];
const LOOKS = {
	success: { Icon: FaCheck, edge: 'border-l-emerald-400/80', badge: 'bg-emerald-400' },
	error: { Icon: FaExclamation, edge: 'border-l-red-400/80', badge: 'bg-red-400' },
	info: { Icon: FaInfo, edge: 'border-l-white/50', badge: 'bg-white' },
};

function Toast({ id, kind, message, duration }) {
	const [held, setHeld] = useState(false);
	const { Icon, edge, badge } = LOOKS[kind];
	useEffect(() => {
		if (held) return undefined;
		const timer = setTimeout(() => dismissToast(id), duration);
		return () => clearTimeout(timer);
	}, [held, id, duration]);

	return (
		<li
			onMouseEnter={() => setHeld(true)}
			onMouseLeave={() => setHeld(false)}
			className={`toast-in pointer-events-auto flex items-center gap-3 rounded-2xl border border-l-[3px] border-white/15 ${edge} bg-[#1c1c24]/95 py-3 pr-2 pl-4 text-sm font-medium text-white shadow-[0_12px_40px_rgba(0,0,0,0.6)]`}
		>
			<span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] text-black ${badge}`}>
				<Icon aria-hidden />
			</span>
			<span className="min-w-0 flex-1">{message}</span>
			<button
				type="button"
				onClick={() => dismissToast(id)}
				aria-label="Close message"
				className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"
			>
				<FaTimes aria-hidden />
			</button>
		</li>
	);
}

export default function Toaster() {
	const items = useSyncExternalStore(toastStore.subscribe, toastStore.get, () => NONE);
	return (
		<ul
			aria-live="polite"
			className="pointer-events-none fixed top-20 right-4 left-4 z-[9999] flex flex-col gap-2.5 sm:left-auto sm:w-[400px]"
		>
			{items.map((item) => (
				<Toast key={item.id} {...item} />
			))}
		</ul>
	);
}
