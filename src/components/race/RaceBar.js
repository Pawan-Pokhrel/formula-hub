'use client';

import Link from '@/components/common/IntentLink';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import Flag from '@/components/ui/Flag';
import { getCountryCode } from '@/lib/circuits';
import { RACE_VIEWS, raceHref } from '@/lib/nav';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import { FaExchangeAlt, FaRegStar, FaStar } from 'react-icons/fa';
import RacePicker from './RacePicker';
import { useRace } from './RaceProvider';

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The four views as links, with the red marker sliding between them. */
function Views({ year, round }) {
	const path = usePathname();
	const list = useRef(null);
	const [marker, setMarker] = useState(null);
	useLayoutEffect(() => {
		const measure = () => {
			const on = list.current?.querySelector('[aria-current=page]');
			if (on) setMarker({ width: on.offsetWidth, translate: `${on.offsetLeft}px 0` });
		};
		measure();
		const watcher = new ResizeObserver(measure);
		watcher.observe(list.current);
		return () => watcher.disconnect();
	}, [path]);
	return (
		<nav aria-label="Views of this race" className="w-full lg:w-auto">
			<div ref={list} className="relative flex w-full gap-1 rounded-2xl border border-white/12 bg-white/5 p-1">
				{marker && (
					<span
						aria-hidden
						className="absolute top-1 bottom-1 left-0 rounded-xl bg-red shadow-[0_0_18px_rgba(225,6,0,0.45)] transition-[translate,width] duration-[530ms] ease-[var(--spring-tab)] calm:duration-0"
						style={marker}
					/>
				)}
				{RACE_VIEWS.map((view) => {
					const href = raceHref(year, round, view.id);
					const on = path === href;
					return (
						<Link
							key={view.id}
							href={href}
							scroll={false}
							aria-current={on ? 'page' : undefined}
							className={`relative flex h-11 flex-1 items-center justify-center rounded-xl px-2 text-[13px] font-semibold transition-colors md:px-5 md:text-sm ${
								on ? `text-white ${marker ? '' : 'bg-red'}` : 'text-white/75 hover:bg-white/8 hover:text-white'
							}`}
						>
							{view.label}
						</Link>
					);
				})}
			</div>
		</nav>
	);
}

/** The top of every race page: which race, its four views, and the way to another race. */
export default function RaceBar() {
	const { year, round, row, race, saved, save } = useRace();
	const [picking, setPicking] = useState(false);
	const name = row?.race_name ?? race?.name ?? `Round ${round}`;
	const country = row?.circuit?.country ?? race?.info.country;
	return (
		<header className="race-bar relative z-20 border-b border-white/10 bg-black/60">
			<div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-2.5 lg:flex-nowrap lg:px-5">
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<Flag code={getCountryCode(country)} title={country} className="h-7! w-[42px]!" />
					<div className="min-w-0">
						<h1 className="truncate text-lg leading-tight font-bold tracking-[-0.01em] lg:text-[22px]">{name}</h1>
						<p className="truncate text-[13px] text-text-2">
							{row?.date ? DAY.format(new Date(row.date)) : year}, round {round}
						</p>
					</div>
				</div>
				<div className="order-3 w-full lg:order-none lg:w-auto">
					<Views year={year} round={round} />
				</div>
				<div className="flex items-center justify-end gap-2 lg:flex-1">
					<button
						type="button"
						onClick={save}
						aria-pressed={saved}
						aria-label="Save this race"
						title={saved ? 'Saved' : 'Save this race'}
						className={`press grid h-11 w-11 place-items-center rounded-full border transition-colors ${saved ? 'border-gold/60 bg-gold/15 text-gold' : 'border-white/20 bg-white/8 text-white/80 hover:border-white/40 hover:text-white'}`}
					>
						{saved ? <FaStar aria-hidden /> : <FaRegStar aria-hidden />}
					</button>
					<Button onClick={() => setPicking(true)} className="max-sm:w-11 max-sm:px-0" aria-label="Change race">
						<FaExchangeAlt aria-hidden /> <span className="max-sm:hidden">Change race</span>
					</Button>
				</div>
			</div>
			<Dialog open={picking} onClose={() => setPicking(false)} title="Change race" wide>
				<RacePicker year={year} round={round} onPick={() => setPicking(false)} />
			</Dialog>
		</header>
	);
}
