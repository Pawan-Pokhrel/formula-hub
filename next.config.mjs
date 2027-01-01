const isDev = process.env.NODE_ENV === 'development';
// Races kept on another address, if any: src/lib/race/load.js.
const REPLAYS = process.env.NEXT_PUBLIC_REPLAYS_URL?.startsWith('http') ? ` ${new URL(process.env.NEXT_PUBLIC_REPLAYS_URL).origin}` : '';

/**
 * What a page may load. Pages are built ahead and shared by everyone, and Next.js writes small
 * scripts into them that differ from page to page. A nonce would need every page to be made
 * per visit, so inline scripts are allowed and everything else is closed: no script from any
 * other address, no frames, no plugins, no form that posts elsewhere.
 */
const CSP = {
	'default-src': "'self'",
	'script-src': `'self' 'unsafe-inline' https://accounts.google.com/gsi/client${isDev ? " 'unsafe-eval'" : ''}`,
	'style-src': "'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
	'img-src': "'self' data: blob: https://*.googleusercontent.com https://*.supabase.co",
	'font-src': "'self'",
	'connect-src': `'self' https://accounts.google.com/gsi/${REPLAYS}${isDev ? ' ws:' : ''}`,
	'frame-src': 'https://accounts.google.com/gsi/',
	'worker-src': "'self' blob:",
	'object-src': "'none'",
	'base-uri': "'self'",
	'form-action': "'self'",
	'frame-ancestors': "'none'",
};

const SECURITY_HEADERS = [
	{ key: 'Content-Security-Policy', value: Object.entries(CSP).map((rule) => rule.join(' ')).join('; ') },
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'DENY' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
	// The Google window has to be able to answer the page that opened it.
	{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
	...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
];

/** The four pages a race used to have, and where each one lives now. */
const OLD_RACE_PAGES = { '/track': 'replay', '/telemetry': 'laps', '/strategy': 'strategy', '/predict': 'forecast' };
const YEAR_AND_ROUND = [
	{ type: 'query', key: 'year', value: '(?<year>\\d{4})' },
	{ type: 'query', key: 'round', value: '(?<round>\\d{1,2})' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactCompiler: true,
	poweredByHeader: false,
	// Old addresses. What came after the "?" goes along.
	async redirects() {
		return [
			{ source: '/schedule', destination: '/races', permanent: true },
			{ source: '/dashboard', destination: '/', permanent: true },
			{ source: '/races/:year(\\d{4})/:round(\\d{1,2})', destination: '/races/:year/:round/replay', permanent: false },
			...Object.entries(OLD_RACE_PAGES).flatMap(([source, view]) => [
				{ source, has: YEAR_AND_ROUND, destination: `/races/:year/:round/${view}`, permanent: true },
				{ source, destination: '/races', permanent: true },
			]),
		];
	},
	// Pictures keep their name when they change, so ask again after a day.
	async headers() {
		return [
			{ source: '/:path*', headers: SECURITY_HEADERS },
			{
				source: '/images/:path*',
				headers: [
					{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
				],
			},
		];
	},
	// Next.js would otherwise write an AGENTS.md into the project on every `next dev`.
	agentRules: false,
	// The share pictures read these from disk, which the build can't see by itself.
	outputFileTracingIncludes: Object.fromEntries(
		['/opengraph-image*', '/compare/picture'].map((route) => [
			route,
			['./src/lib/share/fonts/*.ttf', './public/images/{drivers,cars}/2026*.avif', './public/images/circuits/*.svg'],
		])
	),
	experimental: {
		agentUpgrade: false,
		// Preparing a race can take a while; the usual limit for passed-on calls is 30 seconds.
		proxyTimeout: 120_000,
		staleTimes: {
			dynamic: 30,
			static: 180,
		},
	},
	images: {
		// Smaller than WebP; browsers without it still get WebP.
		formats: ['image/avif', 'image/webp'],
		remotePatterns: [
			// The news pictures, and nothing else: whatever fits here, anybody can have resized at our cost.
			// Profile pictures are shown as they are. `search: ''` allows no "?", which would make each address new.
			{ protocol: 'https', hostname: 'media.formula1.com', pathname: '/image/upload/**', search: '' },
		],
	},
};

export default nextConfig;
