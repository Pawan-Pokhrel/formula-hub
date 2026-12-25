'use client';

import { getSafeNextPath } from '@/lib/auth/safeNextPath';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useSyncExternalStore } from 'react';
import toast from 'react-hot-toast';
import Navbar from './Navbar';

const AUTH_PAGES = ['/login', '/register'];
const PROTECTED_PREFIXES = [
	'/profile',
	'/track',
	'/predict',
	'/strategy',
	'/telemetry',
	'/compare',
];

function isProtectedPath(pathname) {
	return PROTECTED_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
}

/* ─── Minimal branded loading screen ─── */
function BrandedLoader() {
	return (
		<div
			style={{
				position: 'fixed',
				inset: 0,
				zIndex: 99999,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				background: '#000',
			}}
		>
			{/* FormulaHub gradient text */}
			<h1
				style={{
					fontSize: 'clamp(2rem, 5vw, 3.2rem)',
					fontWeight: 900,
					letterSpacing: '-0.02em',
					margin: 0,
					background: 'linear-gradient(135deg, #ffffff 30%, #e11d48 100%)',
					WebkitBackgroundClip: 'text',
					WebkitTextFillColor: 'transparent',
					backgroundClip: 'text',
				}}
			>
				FormulaHub
			</h1>

			{/* Slim animated loading bar */}
			<div
				style={{
					marginTop: 20,
					width: 160,
					height: 2,
					borderRadius: 2,
					background: 'rgba(255,255,255,0.06)',
					overflow: 'hidden',
				}}
			>
				<div
					style={{
						height: '100%',
						borderRadius: 2,
						background: 'linear-gradient(90deg, #e11d48, #fb7185, #e11d48)',
						backgroundSize: '200% 100%',
						animation: 'fhShimmer 1.5s ease-in-out infinite',
					}}
				/>
			</div>

			<style>{`
				@keyframes fhShimmer {
					0% { transform: translateX(-100%); }
					100% { transform: translateX(100%); }
				}
			`}</style>
		</div>
	);
}

/**
 * Auth redirects need the query string (`?next=`), and reading it with
 * useSearchParams() forces the nearest Suspense boundary to render on the
 * client. Keeping that in this render-nothing component, behind its own
 * Suspense boundary, lets every page still be prerendered.
 */
function AuthRedirects({ hasMounted, isAuthenticated, isLoading }) {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const router = useRouter();

	const safePathname = pathname || '';
	const queryString = searchParams.toString();
	const nextParam = searchParams.get('next') || '';
	const isAuthPage = AUTH_PAGES.includes(safePathname);
	const requiresAuth = isProtectedPath(safePathname);
	const redirectedPathRef = useRef('');

	useEffect(() => {
		if (!hasMounted) return;
		if (isLoading) return;

		if (requiresAuth && !isAuthenticated) {
			const requestedPath =
				safePathname + (queryString ? `?${queryString}` : '');

			if (redirectedPathRef.current !== safePathname) {
				toast('Please log in to continue to this area.');
				redirectedPathRef.current = safePathname;
			}
			router.replace(`/login?next=${encodeURIComponent(requestedPath)}`);
			return;
		}

		redirectedPathRef.current = '';

		if (isAuthPage && isAuthenticated) {
			const safeNext = getSafeNextPath(nextParam);
			router.replace(safeNext);
		}
	}, [
		hasMounted,
		isAuthenticated,
		isAuthPage,
		isLoading,
		nextParam,
		safePathname,
		queryString,
		requiresAuth,
		router,
	]);

	return null;
}

export default function ClientLayout({ children }) {
	const pathname = usePathname();
	const { isAuthenticated, isLoading } = useAuth();
	const hasMounted = useSyncExternalStore(
		() => () => {},
		() => true,
		() => false
	);

	const safePathname = pathname || '';
	const isAuthPage = AUTH_PAGES.includes(safePathname);
	const requiresAuth = isProtectedPath(safePathname);
	const redirects = (
		<Suspense fallback={null}>
			<AuthRedirects
				hasMounted={hasMounted}
				isAuthenticated={isAuthenticated}
				isLoading={isLoading}
			/>
		</Suspense>
	);

	if (!hasMounted) {
		return (
			<>
				{redirects}
				{children}
			</>
		);
	}

	// Branded loading screen while auth session is being checked
	if (isLoading && (requiresAuth || isAuthPage)) {
		return (
			<>
				{redirects}
				<BrandedLoader />
			</>
		);
	}

	// On the way to the login page. The page itself is not started: all its requests would fail.
	if (requiresAuth && !isAuthenticated) {
		return (
			<>
				{redirects}
				<Navbar />
				<div className="min-h-screen bg-black" />
			</>
		);
	}

	return (
		<>
			{redirects}
			{!isAuthPage && <Navbar />}
			{children}
		</>
	);
}
