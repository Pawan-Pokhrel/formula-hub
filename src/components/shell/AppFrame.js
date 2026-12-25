'use client';

import { getSafeNextPath } from '@/lib/auth/safeNextPath';
import { NO_FOOTER } from '@/lib/nav';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';

const AUTH_PAGES = ['/login', '/register'];
const NEEDS_ACCOUNT = ['/profile', '/track', '/predict', '/strategy', '/telemetry', '/compare'];

const under = (path, list) => list.some((at) => path === at || path.startsWith(`${at}/`));

/**
 * Sends people to sign in, and back. It reads the address in a component of its own, because
 * that forces its nearest Suspense boundary into the browser; every page can still be
 * prepared on the server.
 */
function Redirects({ path, blocked }) {
	const query = useSearchParams();
	const router = useRouter();
	const { isAuthenticated } = useAuth();
	const here = query.toString() ? `${path}?${query}` : path;
	const next = query.get('next') || '';

	useEffect(() => {
		if (blocked) {
			toast('Sign in to open this page.', { id: 'sign-in' });
			router.replace(`/login?next=${encodeURIComponent(here)}`);
		} else if (isAuthenticated && AUTH_PAGES.includes(path)) {
			router.replace(getSafeNextPath(next));
		}
	}, [blocked, here, isAuthenticated, next, path, router]);
	return null;
}

export default function AppFrame({ nav, footer, children }) {
	const path = usePathname() || '/';
	const { isAuthenticated, isLoading } = useAuth();
	const isAuthPage = AUTH_PAGES.includes(path);
	const personal = under(path, NEEDS_ACCOUNT);
	const blocked = personal && !isLoading && !isAuthenticated;
	// A personal page starts only once we know who it is for: before that its requests fail.
	const wait = personal && !isAuthenticated;

	return (
		<div className="flex min-h-dvh flex-col">
			<Suspense fallback={null}>
				<Redirects path={path} blocked={blocked} />
			</Suspense>
			{!isAuthPage && nav}
			<main id="content" tabIndex={-1} className="min-h-dvh flex-1 outline-none">
				{!wait && children}
			</main>
			{!under(path, NO_FOOTER) && footer}
		</div>
	);
}
