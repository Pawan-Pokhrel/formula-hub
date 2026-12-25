/**
 * Where the API is. A browser asks the website itself, which passes the call on (src/proxy.js):
 * that keeps the sign-in cookie on one site. Our server asks the API directly.
 */
export const API_BASE =
	typeof window === 'undefined' ? process.env.API_URL_INTERNAL || process.env.NEXT_PUBLIC_API_URL || '' : '/api';
