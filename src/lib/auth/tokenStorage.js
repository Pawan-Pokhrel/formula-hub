/**
 * Until December 2026 a page kept the session itself, where any script could read it. It is a
 * cookie now. This only finds an old one, so AuthProvider can hand it over once and forget it.
 */
const OLD_TOKEN_KEY = 'formulahub_access_token';

export function getStoredToken() {
	try {
		return typeof window === 'undefined' ? null : localStorage.getItem(OLD_TOKEN_KEY);
	} catch {
		return null;
	}
}

export function clearStoredToken() {
	try {
		localStorage.removeItem(OLD_TOKEN_KEY);
	} catch {
		// Storage is blocked, so nothing was kept.
	}
}
