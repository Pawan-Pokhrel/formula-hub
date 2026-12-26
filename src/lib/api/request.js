/**
 * The few things we need from an HTTP client, on top of the browser's own fetch: query
 * parameters, JSON both ways, a time limit and one shape for errors.
 *
 * Errors carry `response` ({ status, data }) when the server answered, and `code` when it
 * did not: ERR_CANCELED, ECONNABORTED (too slow) or ERR_NETWORK.
 */

function withParams(url, params) {
	const query = new URLSearchParams();
	for (const [key, value] of Object.entries(params ?? {})) {
		if (value !== undefined && value !== null) query.append(key, value);
	}
	const text = query.toString();
	return text ? `${url}${url.includes('?') ? '&' : '?'}${text}` : url;
}

async function readBody(response) {
	if (response.status === 204) return '';
	const text = await response.text();
	if (!text) return '';
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}

export async function request(method, url, { data, params, headers, signal, timeout, keepalive } = {}) {
	const limit = timeout ? AbortSignal.timeout(timeout) : null;
	const signals = [signal, limit].filter(Boolean);
	const empty = data === undefined || data === null;
	const isForm = typeof FormData !== 'undefined' && data instanceof FormData;

	let response;
	let body;
	try {
		response = await fetch(withParams(url, params), {
			method,
			keepalive,
			credentials: 'same-origin',
			headers: {
				Accept: 'application/json',
				...(!empty && !isForm && { 'Content-Type': 'application/json' }),
				...headers,
			},
			body: empty ? undefined : isForm ? data : JSON.stringify(data),
			signal: signals.length > 1 ? AbortSignal.any(signals) : signals[0],
		});
		body = await readBody(response);
	} catch (cause) {
		const error = new Error('The request failed.', { cause });
		if (signal?.aborted) {
			error.name = 'CanceledError';
			error.code = 'ERR_CANCELED';
		} else {
			error.code = limit?.aborted ? 'ECONNABORTED' : 'ERR_NETWORK';
		}
		throw error;
	}

	if (!response.ok) {
		const error = new Error(`The server answered ${response.status}.`);
		error.response = { status: response.status, data: body, headers: response.headers };
		throw error;
	}
	return { status: response.status, data: body, headers: response.headers };
}
