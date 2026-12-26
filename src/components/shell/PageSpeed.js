'use client';

import { pageKind } from '@/lib/nav';
import { useReportWebVitals } from 'next/web-vitals';
import { useEffect } from 'react';

const NAMES = { LCP: 'lcp', INP: 'inp', CLS: 'cls' };
const measured = {};
const keep = ({ name, value }) => {
	if (NAMES[name]) measured[NAMES[name]] = Math.round(value * 1000) / 1000;
};

/**
 * Tells our own server how fast the page a visit began on was: the kind of page, phone or not,
 * and three numbers. The server keeps counts only. Nothing is sent for a browser that asks
 * websites not to share data.
 */
export default function PageSpeed() {
	useReportWebVitals(keep);

	useEffect(() => {
		if (navigator.globalPrivacyControl) return undefined;
		const began = performance.getEntriesByType('navigation')[0]?.name;
		const page = pageKind(new URL(began || location.href).pathname);
		const phone = matchMedia('(max-width: 767px)').matches;
		const send = () => {
			if (document.visibilityState !== 'hidden' || measured.lcp === undefined) return;
			document.removeEventListener('visibilitychange', send);
			navigator.sendBeacon('/api/page-speed', new Blob([JSON.stringify({ page, phone, ...measured })], { type: 'application/json' }));
		};
		document.addEventListener('visibilitychange', send);
		return () => document.removeEventListener('visibilitychange', send);
	}, []);
	return null;
}
