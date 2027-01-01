/**
 * Gives every failed request the same shape: `status` (0 when no answer came), `kind`
 * and a `message` that can be shown to a person. `response` stays for callers that need
 * the server's own details. A cancelled request is left alone.
 */
export function normalizeApiError(error) {
	if (!error || error.code === 'ERR_CANCELED') return error;

	const status = error.response?.status ?? 0;
	error.status = status;

	if (!status) {
		const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
		error.kind = timedOut ? 'timeout' : 'offline';
		error.message =
			timedOut ?
				'The server took too long to answer. Please try again.'
			:	'The server could not be reached. Check your connection and try again.';
		return error;
	}

	error.kind =
		status === 401 ? 'signed-out'
		: status === 429 ? 'too-many'
		: status >= 500 ? 'server'
		: 'refused';
	const detail = error.response.data?.detail ?? error.response.data?.message;
	if (typeof detail === 'string' && detail.trim()) error.message = detail;
	else if (error.kind === 'too-many') error.message = 'Too many requests. Wait a moment and try again.';
	else if (Array.isArray(detail)) error.message = 'The server can’t use one of those values. Check them and try again.';
	else if (error.kind === 'server') error.message = 'The server had a problem. Please try again in a moment.';
	return error;
}

/** Only a clear "you are not signed in" ends a session. Anything else may pass. */
export function endsSession(error) {
	return error?.response?.status === 401;
}
