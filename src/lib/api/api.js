import { getStoredToken } from '@/lib/auth/tokenStorage';
import { normalizeApiError } from '@/lib/errors/normalizeApiError';
import axios from 'axios';

const TIMEOUT_MS = 15_000;
/** For answers that wait on another company's server or an email. */
export const SLOW_TIMEOUT_MS = 60_000;

// Reads that may take longer than usual. The first two still ask Jolpica or OpenF1 while
// the visitor waits: remove them with tasks 1.10 and 1.32.
const SLOW_PATHS = [
	[/^\/schedule\//, SLOW_TIMEOUT_MS],
	[/^\/standings\//, SLOW_TIMEOUT_MS],
	[/^\/track\/session\/\d+\/\d+$/, 120_000], // a replay file on a slow connection
];

const api = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_URL,
	headers: {
		'Content-Type': 'application/json',
	},
	withCredentials: true,
	timeout: TIMEOUT_MS,
});

api.interceptors.request.use((config) => {
	const token = getStoredToken();
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	if (config.timeout === TIMEOUT_MS) {
		const slow = SLOW_PATHS.find(([path]) => path.test(config.url || ''));
		if (slow) config.timeout = slow[1];
	}
	return config;
});

api.interceptors.response.use(
	(response) => response,
	(error) => Promise.reject(normalizeApiError(error))
);

export default api;
