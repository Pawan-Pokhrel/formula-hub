const SIZE = 512;

/** Opens a file as a picture. Rejects when the browser can't read it. */
export function openPhoto(file) {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const image = new Image();
		image.onload = () => resolve({ url, image });
		image.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error('We can’t read that file. Choose a JPG, PNG or WebP photo.'));
		};
		image.src = url;
	});
}

/** The chosen square (in pixels of the photo) as a small JPEG, so a large photo uploads fast. */
export function cropPhoto(image, { x, y, width, height }) {
	const canvas = document.createElement('canvas');
	canvas.width = SIZE;
	canvas.height = SIZE;
	const pen = canvas.getContext('2d');
	pen.imageSmoothingQuality = 'high';
	pen.drawImage(image, x, y, width, height, 0, 0, SIZE, SIZE);
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The photo couldn’t be prepared. Try another one.'))), 'image/jpeg', 0.9);
	});
}
