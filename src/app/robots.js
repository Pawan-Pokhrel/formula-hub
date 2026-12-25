import { absolute, SITE_URL } from '@/lib/site';

/** Only the real site is for search engines, never a preview or a test copy. */
export default function robots() {
	if (!SITE_URL) return { rules: { userAgent: '*', disallow: '/' } };
	return {
		rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/uploads/', '/kit'] },
		sitemap: absolute('/sitemap.xml'),
	};
}
