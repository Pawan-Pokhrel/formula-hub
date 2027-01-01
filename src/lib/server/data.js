import 'server-only';
import { cache } from 'react';

/**
 * Reads for pages that are the same for everyone. Next.js keeps each answer for a while, so
 * most visitors get a finished page and the API is asked once. Null when it can't be reached:
 * the page then asks again from the browser, so a server that is down never breaks a build.
 */
const BASE = process.env.API_URL_INTERNAL || process.env.NEXT_PUBLIC_API_URL;

const SECRET = process.env.PROXY_SECRET;

export const MINUTES = 60;

// Whether the API failed to answer while this one page was being made.
const outage = cache(() => ({ seen: false }));

/**
 * For pages that are kept and shared, after their reads. When the API was away the page stops here,
 * and Next.js goes on showing the last good one instead of keeping one full of gaps. "There is
 * nothing yet" (404) is an answer, and is shown. A build has no last page, so it takes the gaps.
 */
export function keepLastPage() {
	const live = process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build';
	if (live && outage().seen) throw new Error('The API did not answer. The last good page stays.');
}

/** `extra`: nice to have. A page is good without it, so its absence doesn't hold a new one back. */
export async function readApi(path, { revalidate = 5 * MINUTES, extra = false } = {}) {
	const missed = () => {
		if (!extra) outage().seen = true;
		return null;
	};
	try {
		const response = await fetch(BASE + path, {
			next: { revalidate },
			signal: AbortSignal.timeout(6000),
			// The secret without a visitor tells the API this is us, making a page for everybody.
			headers: { Accept: 'application/json', ...(SECRET && { 'x-proxy-secret': SECRET }) },
		});
		if (!response.ok) return response.status >= 500 || response.status === 429 ? missed() : null;
		return (await response.json())?.data ?? null;
	} catch {
		return missed();
	}
}
