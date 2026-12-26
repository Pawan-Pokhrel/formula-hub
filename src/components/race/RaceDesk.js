'use client';

import SlotNumber from '@/components/ui/SlotNumber';
import Tabs from '@/components/ui/Tabs';
import { useMedia } from '@/lib/useMedia';
import { useStored } from '@/lib/useStored';
import { useState } from 'react';
import { FaKeyboard } from 'react-icons/fa';
import KeyHelp from './KeyHelp';
import Player, { LapBox } from './Player';
import { useClock, useRace, useSecond } from './RaceProvider';
import RaceTower, { TowerModes } from './RaceTower';
import SourceNote from './SourceNote';
import { useRaceKeys } from './useRaceKeys';

const FAST = 5;

/** "Lap 41 of 66", "Grid" or "Finish". */
export function LapLine({ second, fast }) {
	const { race } = useRace();
	const strong = 'text-xl font-extrabold text-white';
	if (second === 0) return <p className={strong}>Grid</p>;
	if (second >= race.end) return <p className={strong}>Finish</p>;
	return (
		<p className="flex items-baseline gap-1.5 text-[15px] font-semibold text-text-2">
			Lap <SlotNumber still={fast} className="text-2xl leading-none font-extrabold text-white">{race.lapAt(second)}</SlotNumber> of {race.totalLaps}
		</p>
	);
}

/**
 * The frame of Strategy and Forecast: the order on the left, the work in the middle, the player
 * below. On a phone the middle becomes cards behind tabs, with `action` above the player.
 *
 * `parts` are { value, label, body }; on a wide screen `children` lays the same bodies out.
 */
export default function RaceDesk({ parts, children, keys, keyList, action, lamps }) {
	const { race, car, choose } = useRace();
	const second = useSecond();
	const fast = useClock((now) => now.speed > FAST && now.playing);
	const seeks = useClock((now) => now.seeks);
	const desktop = useMedia('(min-width: 1024px)');
	const [mode, setMode] = useStored('fh-desk-tower', 'interval');
	const [tab, setTab] = useState(parts[0].value);
	const [help, setHelp] = useState(false);
	useRaceKeys({ ...keys, '?': () => setHelp(true) });

	const board = race.board(second);
	const tower = (large) =>
		board && <RaceTower race={race} board={board} second={second} mode={mode} car={car} onChoose={choose} fast={fast} jump={seeks} large={large} />;
	const modes = <TowerModes mode={mode} onMode={setMode} large={!desktop} />;

	if (!desktop) {
		const items = [...parts.map(({ value, label }) => ({ value, label })), { value: 'order', label: 'Order' }];
		return (
			<div className="page-lamps relative flex-1 pb-52" style={lamps}>
				<LapBox id="desk-lap" className="px-4 pt-3 sm:hidden" />
				<div className="px-3 pt-3">
					<Tabs label="Parts of this page" items={items} value={tab} onChange={setTab} panel="desk-panel" className="stretch-tabs" />
				</div>
				<SourceNote className="mx-3 mt-3" />
				<div id="desk-panel" role="tabpanel" className="space-y-4 px-3 pt-4">
					{tab === 'order' ?
						<>
							{modes}
							{tower(true)}
						</>
					:	parts.find((part) => part.value === tab)?.body}
				</div>
				<div className="fixed inset-x-0 bottom-0 z-30">
					{action && <div className="border-t border-white/12 bg-[#0b0b0e]/95 px-3 pt-2.5 pb-1">{action}</div>}
					<Player className="border-t-0! pb-[max(8px,env(safe-area-inset-bottom))]!" />
				</div>
			</div>
		);
	}
	return (
		<div className="replay-height flex flex-col bg-black">
			<div className="flex min-h-0 flex-1">
				<aside aria-label="Order" className="flex w-[264px] shrink-0 flex-col border-r border-white/12 bg-[#0b0b0e] xl:w-[284px]">
					<div className="shrink-0 space-y-2 border-b border-white/12 px-3 pt-2.5 pb-2.5">
						<LapLine second={second} fast={fast} />
						{modes}
					</div>
					<div className="min-h-0 flex-1">{tower(false)}</div>
				</aside>
				<div className="min-w-0 flex-1 overflow-y-auto">
					<div className="page-lamps relative min-h-full px-5 pt-5 pb-10 xl:px-7" style={lamps}>
						<div className="mx-auto max-w-[1500px]">
							<SourceNote className="mb-4 w-fit" />
							{children}
						</div>
					</div>
				</div>
			</div>
			<Player>
				<button type="button" aria-label="Keyboard shortcuts" title="Keyboard shortcuts" onClick={() => setHelp(true)} className="press grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/55 text-white/80 hover:border-white/45 hover:text-white max-xl:hidden">
					<FaKeyboard aria-hidden />
				</button>
			</Player>
			<KeyHelp open={help} onClose={() => setHelp(false)} more={keyList} />
		</div>
	);
}

/** A titled card of a race page. */
export function Card({ title, lead, aside, children, className = '' }) {
	return (
		<section className={`panel min-w-0 p-4 sm:p-5 ${className}`}>
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<div>
					<h2 className="text-lg font-bold">{title}</h2>
					{lead && <p className="mt-1 text-[15px] text-text-2">{lead}</p>}
				</div>
				{aside}
			</div>
			<div className="mt-4">{children}</div>
		</section>
	);
}
