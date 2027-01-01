import { forget } from '@/lib/useStored';
import { clearStoredToken, getStoredToken } from './tokenStorage';

/**
 * Who is signed in, as this browser last knew it. The session itself is a cookie that scripts
 * can't read; a second cookie only says that there is one. The remembered name and picture let
 * the menu show them at once, while the server is asked.
 */
const USER_KEY = 'formulahub_user';
const UNKNOWN = Object.freeze({ user: null, isAuthenticated: false, isLoading: true });
const NOBODY = Object.freeze({ user: null, isAuthenticated: false, isLoading: false });

const listeners = new Set();
let state;

function rememberedUser() {
	try {
		return JSON.parse(localStorage.getItem(USER_KEY));
	} catch {
		return null;
	}
}

function hasSession() {
	return /(?:^|;\s*)fh_in=1/.test(document.cookie) || Boolean(getStoredToken());
}

function read() {
	if (!hasSession()) return NOBODY;
	const user = rememberedUser();
	return user ? { user, isAuthenticated: true, isLoading: false } : UNKNOWN;
}

function set(next) {
	state = next;
	for (const tell of listeners) tell();
}

export const sessionStore = {
	hasSession,
	get: () => (state ??= read()),
	getOnServer: () => UNKNOWN,
	subscribe(tell) {
		listeners.add(tell);
		// Signing in or out in another tab counts here too.
		const other = (event) => event.key === USER_KEY && set(read());
		window.addEventListener('storage', other);
		return () => {
			listeners.delete(tell);
			window.removeEventListener('storage', other);
		};
	},
	signedIn(user) {
		try {
			localStorage.setItem(USER_KEY, JSON.stringify(user));
		} catch {
			// Private mode: the next page asks the server first.
		}
		set({ user, isAuthenticated: true, isLoading: false });
	},
	/** Forgets what this browser remembers, without telling the open page. */
	wipe() {
		clearStoredToken();
		// The next person at this computer starts afresh.
		forget('fh-race');
		forget('fh-home');
		try {
			localStorage.removeItem(USER_KEY);
			localStorage.removeItem('formulahub.dashboard.preferences.v1');
			// Written by older versions of the site.
			localStorage.removeItem('formulahub.profile.favorites.v1');
			void window.caches?.delete('formulahub-avatar-cache-v1');
		} catch {
			// Nothing was kept.
		}
	},
	signedOut() {
		sessionStore.wipe();
		set(NOBODY);
	},
	/** The server can't be asked, and nothing is remembered: stop waiting. */
	giveUp() {
		if (sessionStore.get().isLoading) set(NOBODY);
	},
};
