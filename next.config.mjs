/** @type {import('next').NextConfig} */
const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';

function toRemotePattern(urlValue) {
	try {
		const parsed = new URL(urlValue);
		return {
			protocol: parsed.protocol.replace(':', ''),
			hostname: parsed.hostname,
			port: parsed.port || '',
			pathname: '/**',
		};
	} catch {
		return null;
	}
}

const apiPattern = toRemotePattern(apiUrl);

const nextConfig = {
	reactCompiler: true,
	// Pictures keep their name when they change, so ask again after a day.
	async headers() {
		return [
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
	experimental: {
		agentUpgrade: false,
		staleTimes: {
			dynamic: 30,
			static: 180,
		},
	},
	images: {
		// Smaller than WebP; browsers without it still get WebP.
		formats: ['image/avif', 'image/webp'],
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 'lh3.googleusercontent.com',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: '**.googleusercontent.com',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: '**.formula1.com',
				pathname: '/**',
			},
			{ protocol: 'http', hostname: 'localhost', pathname: '/**' },
			{ protocol: 'http', hostname: '127.0.0.1', pathname: '/**' },
			{ protocol: 'https', hostname: 'localhost', pathname: '/**' },
			{ protocol: 'https', hostname: '127.0.0.1', pathname: '/**' },
			...(apiPattern ? [apiPattern] : []),
		],
	},
};

export default nextConfig;
