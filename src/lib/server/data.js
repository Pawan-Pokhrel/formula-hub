import 'server-only';

/**
 * Reads for pages that are the same for everyone. Next.js keeps each answer for a while, so
 * most visitors get a finished page and the API is asked once. Null when it can't be reached:
 * the page then asks again from the browser, so a server that is down never breaks a build.
 */
const BASE = process.env.API_URL_INTERNAL || process.env.NEXT_PUBLIC_API_URL;

export const MINUTES = 60;

export async function readApi(path, { revalidate = 5 * MINUTES } = {}) {
	try {
		const response = await fetch(BASE + path, {
			next: { revalidate },
			signal: AbortSignal.timeout(6000),
			headers: { Accept: 'application/json' },
		});
		if (!response.ok) return null;
		return (await response.json())?.data ?? null;
	} catch {
		return null;
	}
}
