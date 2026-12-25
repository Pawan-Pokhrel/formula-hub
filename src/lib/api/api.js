import { getStoredToken } from '@/lib/auth/tokenStorage';
import { normalizeApiError } from '@/lib/errors/normalizeApiError';
import { API_BASE } from './base';
import { request } from './request';

const TIMEOUT_MS = 15_000;
/** For answers that wait on another company's server or an email. */
export const SLOW_TIMEOUT_MS = 60_000;

// Reads that may take longer than usual.
const SLOW_PATHS = [
	[/^\/schedule\/telemetry\/session/, SLOW_TIMEOUT_MS], // an older session, loaded when asked for
	[/^\/track\/session\/\d+\/\d+$/, 120_000], // a replay file on a slow connection
];

// Another website can't add this header, so the API knows the page that asks is ours.
const OURS = { 'X-Requested-With': 'FormulaHub' };

async function send(method, path, { headers, timeout, ...options } = {}) {
	const token = getStoredToken(); // only until AuthProvider has moved it into the cookie
	try {
		return await request(method, API_BASE + path, {
			...options,
			headers: { ...OURS, ...(token && { Authorization: `Bearer ${token}` }), ...headers },
			timeout: timeout ?? SLOW_PATHS.find(([slow]) => slow.test(path))?.[1] ?? TIMEOUT_MS,
		});
	} catch (error) {
		throw normalizeApiError(error);
	}
}

const api = {
	get: (path, options) => send('GET', path, options),
	delete: (path, options) => send('DELETE', path, options),
	post: (path, data, options) => send('POST', path, { ...options, data }),
	patch: (path, data, options) => send('PATCH', path, { ...options, data }),
	put: (path, data, options) => send('PUT', path, { ...options, data }),
};

export default api;
