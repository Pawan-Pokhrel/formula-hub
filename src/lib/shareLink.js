import toast from './toast';

/** Hands a link to the phone's share sheet, or copies it. */
export async function shareLink(path, title) {
	const url = new URL(path, location.origin).href;
	if (navigator.share && matchMedia('(pointer: coarse)').matches) {
		try {
			await navigator.share({ url, title });
		} catch {
			// Closed without sharing.
		}
		return;
	}
	try {
		await navigator.clipboard.writeText(url);
		toast.success('Link copied', { id: 'share' });
	} catch {
		toast.error('The browser did not allow copying. The address bar has the link.', { id: 'share' });
	}
}
