'use client';

import Link from '@/components/common/IntentLink';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import { nearestPages } from '@/lib/nearest';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

/** Ways back from an address that doesn't exist: the nearest names, a search and the main pages. */
export default function OffTrack() {
	const path = usePathname() || '/';
	const router = useRouter();
	const [text, setText] = useState('');
	let near = [];
	try {
		near = nearestPages(path);
	} catch {
		// An address that isn't even valid text has no neighbours.
	}
	return (
		<>
			{near.length > 0 && (
				<p className="mt-4 text-lg">
					Did you mean{' '}
					{near.map((page, i) => (
						<span key={page.href}>
							{i > 0 && (i === near.length - 1 ? ' or ' : ', ')}
							<Link href={page.href} className="font-semibold underline underline-offset-4">{page.name}</Link>
						</span>
					))}
					?
				</p>
			)}
			<form
				role="search"
				className="mt-7 flex max-w-md items-end gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					if (text.trim()) router.push(`/drivers?q=${encodeURIComponent(text.trim())}`);
				}}
			>
				<Field label="Search drivers" type="search" autoComplete="off" placeholder="Name, number or country" value={text} onChange={(event) => setText(event.target.value)} className="min-w-0 flex-1" />
				<Button type="submit" look="red" className="h-12">Search</Button>
			</form>
			<div className="mt-6 flex flex-wrap gap-3">
				<Button href="/">Home</Button>
				<Button href="/races">Races</Button>
				<Button href="/standings">Standings</Button>
				<Button href="/teams">Teams</Button>
			</div>
		</>
	);
}
