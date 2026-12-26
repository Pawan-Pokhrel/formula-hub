'use client';

import { describe, inFeed } from '@/lib/race/words';
import { useRace } from '../RaceProvider';

const SHOWN_SEC = 9;

/** What just happened, for a few seconds, while the feed is out of the way. Press it for the feed. */
export default function NewsFlash({ second, onOpen }) {
	const { race } = useRace();
	const event = race.events.slice(0, race.eventsBy(second)).findLast((one) => inFeed(one, 'all'));
	if (second === 0 || !event || second - event.t > SHOWN_SEC) return null;
	const words = describe(event, race);
	return (
		<button
			key={`${event.kind}-${event.t}-${event.car ?? ''}`}
			type="button"
			onClick={onOpen}
			title="Open the feed"
			className="float-card feed-in pointer-events-auto flex w-[min(300px,100%)] items-stretch gap-3 rounded-xl border border-white/20 py-2.5 pr-4 pl-2.5 text-left hover:border-white/50"
		>
			<span aria-hidden className="w-1 shrink-0 rounded-full" style={{ background: race.drivers[event.car]?.color ?? 'rgb(255 255 255 / 0.4)' }} />
			<span className="min-w-0">
				<span className="block text-sm leading-snug font-bold">{words.title}</span>
				{words.detail && event.kind !== 'pit' && event.kind !== 'stop' && <span className="block truncate text-[13px] text-text-2">{words.detail}</span>}
			</span>
		</button>
	);
}
