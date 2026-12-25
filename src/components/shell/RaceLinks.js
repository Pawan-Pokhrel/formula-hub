'use client';

import Link from '@/components/common/IntentLink';
import { useRaceLinks } from '@/lib/useLastRace';

/** The four pages of the race you last had open, for the footer. */
export default function RaceLinks({ className }) {
	const { links } = useRaceLinks();
	return links.map((item) => (
		<li key={item.id}>
			<Link href={item.href} className={className}>{item.label}</Link>
		</li>
	));
}
