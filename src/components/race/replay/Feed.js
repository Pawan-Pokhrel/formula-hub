'use client';

import { FEED_KINDS, describe, inFeed } from '@/lib/race/words';
import { useState } from 'react';
import { FaCarCrash, FaCrown, FaExchangeAlt, FaExclamationTriangle, FaFlag, FaFlagCheckered, FaStopwatch, FaTools } from 'react-icons/fa';
import { useRace } from '../RaceProvider';

const ICONS = { start: FaFlag, pass: FaExchangeAlt, lead: FaCrown, pit: FaTools, flag: FaExclamationTriangle, stop: FaExclamationTriangle, out: FaCarCrash, fastest: FaStopwatch, finish: FaFlagCheckered };
const TINT = { start: 'text-emerald-300', flag: 'text-flag-sc', stop: 'text-flag-sc', out: 'text-[#ff7a73]', fastest: 'text-best' };
const SHOWN = 80;

/** What a stop says until it is over: how long it takes and what comes after are still to come. */
const NOW = { pit: 'In the pit lane now', stop: 'Standing still' };

/** What has happened so far, newest first. Press a line to watch it. `open` are the stops still going on. */
export default function Feed({ count, open }) {
	const { race, clock, choose, car } = useRace();
	const [filter, setFilter] = useState('all');
	const seen = race.events.slice(0, count).filter((event) => inFeed(event, filter)).slice(-SHOWN).reverse();
	return (
		<div className="flex h-full min-h-0 flex-col">
			<div role="radiogroup" aria-label="Show in the feed" className="flex shrink-0 gap-1 overflow-x-auto px-2 py-2.5 [scrollbar-width:none] lg:justify-between lg:gap-0.5">
				{FEED_KINDS.map(({ value, label }) => (
					<button
						key={value}
						type="button"
						role="radio"
						aria-checked={filter === value}
						onClick={() => setFilter(value)}
						className={`h-8 shrink-0 rounded-full border px-2 text-[13px] lg:max-[1799px]:px-1.5 lg:max-[1799px]:text-xs font-semibold transition-colors max-lg:h-10 max-lg:px-3.5 ${filter === value ? 'border-white bg-white text-black' : 'border-white/15 bg-white/5 text-white/80 hover:border-white/40'}`}
					>
						{label}
					</button>
				))}
			</div>
			{seen.length === 0 ?
				<p className="px-4 py-6 text-[15px] text-text-2">{count <= 1 ? 'Press Play. What happens in the race appears here.' : 'Nothing of this kind so far.'}</p>
			:	<ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
					{seen.map((event) => {
						const words = describe(event, race);
						const detail = open.split(' ').includes(`${event.kind}-${event.t}-${event.car}`) ? NOW[event.kind] : words.detail;
						const Icon = ICONS[event.kind];
						const driver = race.drivers[event.car];
						return (
							<li key={`${event.kind}-${event.t}-${event.car ?? ''}-${event.other ?? ''}`} className="feed-in">
								<button
									type="button"
									onClick={() => {
										clock.seek(Math.max(0, event.t - 6));
										if (event.car && event.car !== car) choose(event.car);
									}}
									title="Watch it again"
									className={`relative flex w-full items-start gap-3 rounded-xl py-2.5 pr-2 pl-4 text-left transition-colors hover:bg-white/9 ${event.m ? 'bg-white/6' : ''}`}
								>
									<span aria-hidden className="absolute inset-y-2 left-1 w-1 rounded-full" style={{ background: driver?.color ?? 'rgb(255 255 255 / 0.3)' }} />
									<Icon aria-hidden className={`mt-1 shrink-0 text-[13px] ${TINT[event.kind] ?? 'text-white/75'}`} />
									<span className="min-w-0 flex-1">
										<span className={`block text-sm leading-snug ${event.m ? 'font-bold' : 'font-medium'}`}>{words.title}</span>
										{detail && <span className="block text-[13px] leading-snug text-text-2">{detail}</span>}
									</span>
									<span className="shrink-0 text-[13px] text-text-2 tabular-nums">Lap {event.lap}</span>
								</button>
							</li>
						);
					})}
				</ol>
			}
		</div>
	);
}
