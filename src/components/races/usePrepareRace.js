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
				const now = await getGenerationStatus(year, round).catch(async (error) => {
					if (error.status !== 401) throw error;
					// Only an account may ask how it goes. Anybody can see whether the race is there.
					const { replayUrl } = await import('@/lib/race/load');
					return { status: (await fetch(replayUrl(year, round), { cache: 'no-store' })).ok ? 'ready' : 'generating' };
				});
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

	const [seconds, setSeconds] = useState(0);
	useEffect(() => {
		if (!job.busy) return undefined;
		const began = Date.now();
		const timer = setInterval(() => setSeconds(Math.floor((Date.now() - began) / 1000)), 1000);
		return () => {
			clearInterval(timer);
			setSeconds(0);
		};
	}, [job.busy]);

	return {
		...job,
		/** "1:20", how long we have been waiting here. */
		waited: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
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
