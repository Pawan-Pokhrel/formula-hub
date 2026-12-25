'use client';

import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { useEffect, useRef, useState } from 'react';

/** While `unsaved`, a link asks before it leaves the page, and so does closing the tab. */
export default function LeaveWarning({ unsaved }) {
	const [link, setLink] = useState(null);
	const leaving = useRef(false);

	useEffect(() => {
		if (!unsaved) return undefined;
		const onClose = (event) => {
			if (!leaving.current) event.preventDefault();
		};
		const onClick = (event) => {
			const wanted = event.target.closest?.('a[href]');
			const elsewhere = event.button || event.ctrlKey || event.metaKey || event.shiftKey || wanted?.target === '_blank';
			if (!wanted || elsewhere || wanted.pathname === window.location.pathname) return;
			event.preventDefault();
			event.stopPropagation();
			setLink(wanted.href);
		};
		window.addEventListener('beforeunload', onClose);
		window.addEventListener('click', onClick, true);
		return () => {
			window.removeEventListener('beforeunload', onClose);
			window.removeEventListener('click', onClick, true);
		};
	}, [unsaved]);

	return (
		<Dialog open={Boolean(link)} onClose={() => setLink(null)} title="Leave without saving?">
			<p className="text-[15px] text-text-2">You changed your details and haven’t saved them yet.</p>
			<div className="mt-6 flex flex-wrap gap-3">
				<Button look="red" onClick={() => setLink(null)}>
					Stay here
				</Button>
				<Button
					onClick={() => {
						leaving.current = true;
						window.location.assign(link);
					}}
				>
					Leave without saving
				</Button>
			</div>
		</Dialog>
	);
}
