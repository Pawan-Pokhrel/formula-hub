'use client';

import Button from '@/components/ui/Button';
import PageShell from '@/components/ui/PageShell';
import { useEffect } from 'react';

export default function ErrorPage({ error, reset }) {
	useEffect(() => {
		console.error(error);
	}, [error]);
	return (
		<PageShell className="grid min-h-[60dvh] content-center">
			<p className="text-sm font-semibold text-red-300">Red flag</p>
			<h1 className="mt-2 text-3xl font-bold md:text-5xl">This page stopped working</h1>
			<p className="mt-4 max-w-lg text-lg text-text-2">The fault is ours, not yours. Try again, or go back to the start.</p>
			<div className="mt-8 flex flex-wrap gap-3">
				<Button look="red" onClick={reset}>Try again</Button>
				<Button href="/">Home</Button>
			</div>
		</PageShell>
	);
}
