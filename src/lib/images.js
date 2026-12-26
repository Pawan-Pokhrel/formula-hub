/** Set NEXT_PUBLIC_PHOTOS=off to show the site without photos, cars and team badges. */
export const SHOW_PHOTOS = process.env.NEXT_PUBLIC_PHOTOS !== 'off';

/** Activity saved before the pictures became AVIF still names the PNG. */
export function currentImage(path) {
	return path?.startsWith('/images/') ? path.replace(/\.png$/, '.avif') : path;
}
