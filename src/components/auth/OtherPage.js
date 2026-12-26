'use client';

import Link from '@/components/common/IntentLink';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const STYLE = 'inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4 hover:text-red-200';

function WithNext({ href, children }) {
	const next = useSearchParams().get('next');
	return (
		<Link href={next ? `${href}?next=${encodeURIComponent(next)}` : href} className={STYLE}>
			{children}
		</Link>
	);
}

/** From signing in to registering and back, without forgetting where the visitor was going. */
export default function OtherPage({ question, href, children }) {
	return (
		<p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 text-[15px] text-text-2">
			{question}
			<Suspense fallback={<Link href={href} className={STYLE}>{children}</Link>}>
				<WithNext href={href}>{children}</WithNext>
			</Suspense>
		</p>
	);
}
