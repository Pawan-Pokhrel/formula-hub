'use client';

import { getGenerationStatus, triggerGeneration } from '@/lib/api/trackApi';
import { useEffect, useState } from 'react';

const ASK_EVERY_MS = 4000;

/** Prepares one race of a list and follows it until it can be watched. */
export function usePrepareRace({ year, round, state }, onReady) {
	const [job, setJob] = useState({ busy: state === 'preparing' });

	useEffect(() => {
		if (!job.busy) return undefined;
		const timer = setInterval(async () => {
			try {
				const now = await getGenerationStatus(year, round);
				if (now.status === 'ready') {
					setJob({ busy: false });
					onReady();
				} else if (now.status === 'error') setJob({ busy: false, error: new Error(now.message || 'This race could not be prepared.') });
				else setJob((before) => (before.message === now.message ? before : { ...before, message: now.message }));
			} catch {
				// The next question may be answered again.
			}
		}, ASK_EVERY_MS);
		return () => clearInterval(timer);
	}, [job.busy, year, round, onReady]);

	return {
		...job,
		async start() {
			setJob({ busy: true });
			try {
				await triggerGeneration(year, round);
			} catch (error) {
				setJob({ busy: false, error });
			}
		},
	};
}
