'use client';

import { useEffect, useId, useRef } from 'react';
import { FaTimes } from 'react-icons/fa';

/**
 * The browser's own dialog: focus stays inside, Escape closes, and focus returns to where it
 * was. On a phone it rises from the bottom as a sheet.
 */
export default function Dialog({ open, onClose, title, children, wide = false }) {
	const ref = useRef(null);
	const id = useId();
	useEffect(() => {
		const dialog = ref.current;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	}, [open]);

	return (
		<dialog
			ref={ref}
			aria-labelledby={id}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => event.target === ref.current && onClose()}
			className={`dialog m-auto max-h-[88dvh] w-[calc(100%-32px)] overflow-hidden rounded-3xl border border-white/15 bg-[#111115] p-0 text-white shadow-[0_40px_120px_rgba(0,0,0,0.9)] max-sm:mb-4 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
		>
			<div className="flex max-h-[88dvh] flex-col">
				<div className="flex items-center justify-between gap-4 border-b border-white/10 py-3 pr-3 pl-6">
					<h2 id={id} className="text-lg font-semibold">
						{title}
					</h2>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close"
						className="grid h-11 w-11 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
					>
						<FaTimes aria-hidden />
					</button>
				</div>
				<div className="overflow-y-auto p-6">{open && children}</div>
			</div>
		</dialog>
	);
}
