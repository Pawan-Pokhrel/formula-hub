/** The site's public address. Unset outside production, and then search engines are kept away. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || null;
export const absolute = (path = '') => new URL(path, SITE_URL ?? 'http://localhost:3000').href;
