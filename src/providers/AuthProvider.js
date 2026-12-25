'use client';

import authApi from '@/lib/api/authApi';
import { sessionStore } from '@/lib/auth/sessionStore';
import { clearStoredToken, getStoredToken } from '@/lib/auth/tokenStorage';
import { endsSession } from '@/lib/errors/normalizeApiError';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

const AuthContext = createContext(null);

// Waits before asking again who is signed in, when the server gave no clear answer.
const RETRY_DELAYS_MS = [2000, 5000, 15000, 30000];

async function whoAmI() {
	const old = getStoredToken();
	if (!old) return (await authApi.me()).data;
	const { data } = await authApi.adoptSession(old);
	clearStoredToken();
	return data;
}

const actions = {
	async login(credentials) {
		const { data } = await authApi.login(credentials);
		sessionStore.signedIn(data);
		return data;
	},
	/** `password` once connects Google to an account that already has one. */
	async googleAuth(credential, password) {
		const { data } = await authApi.googleAuth(credential, password);
		sessionStore.signedIn(data);
		return data;
	},
	async verifyEmail(payload) {
		const { data } = await authApi.verifyEmail(payload);
		sessionStore.signedIn(data);
		return data;
	},
	async resetPassword(payload) {
		const { data } = await authApi.resetPassword(payload);
		sessionStore.signedIn(data);
		return data;
	},
	/** After the profile changed; `user` is what the server sent back. */
	setUser: (user) => sessionStore.signedIn(user),
	async logout() {
		// The cookie is the server's to remove, so a failed call must not look like success.
		await authApi.logout();
		sessionStore.signedOut();
		// A full load, so nothing of the account stays in memory.
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination
		window.location.assign('/');
	},
	/** The account is gone, and the server has ended the session. The open page can still say so. */
	forget: sessionStore.wipe,
};

export function AuthProvider({ children }) {
	const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, sessionStore.getOnServer);

	// What the browser remembers is shown first, then checked with the server. A failed request
	// says nothing about the session, so the person stays signed in and we ask again.
	useEffect(() => {
		if (!sessionStore.hasSession()) return undefined;
		let stopped = false;
		let timer;
		const refresh = async (attempt) => {
			try {
				const user = await whoAmI();
				if (!stopped) sessionStore.signedIn(user);
			} catch (error) {
				if (stopped) return;
				if (endsSession(error)) sessionStore.signedOut();
				else if (attempt < RETRY_DELAYS_MS.length) timer = setTimeout(() => refresh(attempt + 1), RETRY_DELAYS_MS[attempt]);
				else sessionStore.giveUp();
			}
		};
		void refresh(0);
		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}, []);

	const value = useMemo(
		// `token` is no secret: older pages only ask whether there is one.
		() => ({ ...session, token: session.isAuthenticated ? 'cookie' : null, ...actions }),
		[session]
	);
	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) throw new Error('useAuth must be used within AuthProvider');
	return context;
}
