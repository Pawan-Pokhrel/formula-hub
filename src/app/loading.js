import { Slot, Slots } from '@/components/ui/State';
import PageShell from '@/components/ui/PageShell';

/** Holds the space of a page that is on its way: its title, then its first cards. */
export default function Loading() {
	return (
		<PageShell>
			<Slots label="Loading page" className="min-h-[70vh]">
				<Slot className="h-10 w-72 max-w-full" />
				<Slot className="mt-4 h-5 w-[28rem] max-w-full" />
				<div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
					{Array.from({ length: 6 }, (_, at) => (
						<Slot key={at} className="h-64 rounded-2xl" />
					))}
				</div>
			</Slots>
		</PageShell>
	);
}
