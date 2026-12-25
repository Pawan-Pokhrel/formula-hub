/**
 * Where to send someone after signing in.
 *
 * `next` comes from the address bar, so anyone can put anything in it. The value
 * is resolved the way the browser will resolve it, and kept only if it stays on
 * this site. Checking the text itself is not enough: `/\evil.com` and
 * `/<tab>/evil.com` both look like local paths and both leave the site.
 */
const BASE = 'https://formulahub.invalid';
const AUTH_PAGES = ['/login', '/register'];

export function getSafeNextPath(next, fallback = '/dashboard') {
	if (typeof next !== 'string' || !next.startsWith('/')) return fallback;

	let url;
	try {
		url = new URL(next, BASE);
	} catch {
		return fallback;
	}
	if (url.origin !== BASE || url.pathname.startsWith('//')) return fallback;

	const page = url.pathname.toLowerCase().replace(/\/+$/, '');
	if (AUTH_PAGES.includes(page)) return fallback;

	return url.pathname + url.search + url.hash;
}
