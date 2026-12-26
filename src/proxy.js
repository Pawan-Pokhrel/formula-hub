import { NextResponse } from 'next/server';

/**
 * Passes /api and /uploads on to the API. Browsers then only ever talk to this site, so the
 * sign-in cookie is ours alone and can be hidden from scripts. The API sees every call come
 * from here; the shared secret lets it believe us about who really asked.
 */
const API = (process.env.API_URL_INTERNAL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
const SECRET = process.env.PROXY_SECRET || '';

export function proxy(request) {
	if (!API) return NextResponse.json({ detail: 'The API address is not set.' }, { status: 502 });
	const { pathname, search } = request.nextUrl;
	const target = pathname.startsWith('/api/') ? API + pathname.slice('/api'.length) : new URL(API).origin + pathname;

	const headers = new Headers(request.headers);
	headers.delete('x-proxy-secret');
	headers.delete('x-visitor-ip');
	const visitor = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
	if (SECRET && visitor) {
		headers.set('x-proxy-secret', SECRET);
		headers.set('x-visitor-ip', visitor);
	}
	return NextResponse.rewrite(target + search, { request: { headers } });
}

export const config = { matcher: ['/api/:path*', '/uploads/:path*'] };
