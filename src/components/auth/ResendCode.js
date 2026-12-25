'use client';

import { useEffect, useState } from 'react';

const WAIT_SECONDS = 30;

/** Asks for another code. `sent` says whether one is already on its way. */
export default function ResendCode({ send, sent = true }) {
	const [left, setLeft] = useState(sent ? WAIT_SECONDS : 0);
	const [said, setSaid] = useState('');

	useEffect(() => {
		if (!left) return undefined;
		const timer = setTimeout(() => setLeft(left - 1), 1000);
		return () => clearTimeout(timer);
	}, [left]);

	const again = async () => {
		if (left) return;
		setLeft(WAIT_SECONDS);
		setSaid('');
		const refused = await send().then(() => null, (error) => error);
		if (refused) setLeft(0);
		setSaid(refused ? refused.message : 'A new code is on its way. The old one no longer works.');
	};

	return (
		<div className="text-sm text-text-2">
			<p>
				Nothing there? Look in your spam folder
				{left > 0 ?
					<span className="tabular-nums">, or ask for a new code in {left} s.</span>
				:	<>
						, or{' '}
						<button type="button" onClick={again} className="min-h-11 font-semibold text-white underline underline-offset-4 hover:text-red-200">
							send a new code
						</button>
						.
					</>
				}
			</p>
			<p role="status" className="text-white/85">
				{said}
			</p>
		</div>
	);
}
