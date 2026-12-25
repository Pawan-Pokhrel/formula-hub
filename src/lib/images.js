/** Activity saved before the pictures became AVIF still names the PNG. */
export function currentImage(path) {
	return path?.startsWith('/images/') ? path.replace(/\.png$/, '.avif') : path;
}
