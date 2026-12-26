'use client';

import SlotNumber from '@/components/ui/SlotNumber';
import Tabs from '@/components/ui/Tabs';
import TeamSurface from '@/components/ui/TeamSurface';
import { count, firstBand, percent, verdict } from '@/lib/marks';
import { useState } from 'react';

const VIOLET = '#6b2fd6';
const DOTS = Array.from({ length: 100 }, (_, i) => i);

const KINDS = {
	passes: { tab: 'Passes', of: 'Of passes we rated', did: 'happened', what: 'Will the car behind get past within three laps? Asked on every lap for every pair within three seconds.' },
	engineer: { tab: 'Pit calls', of: 'When we gave a driver', to: 'to finish ahead of a rival,', did: 'did', what: 'Would he finish ahead of a car near him, with the stop his team really made? Asked at five points of every race.' },
};

/** One dot is one in a hundred: filled when it happened, ringed up to what we said. */
function Hundred({ bin }) {
	const said = Math.round(bin.said * 100);
	const happened = Math.round(bin.happened * 100);
	return (
		<div aria-hidden className="grid grid-cols-20 gap-[5px] sm:grid-cols-[repeat(10,16px)] sm:gap-2">
			{DOTS.map((i) => (
				<span
					key={i}
					className={`aspect-square rounded-full border transition-colors duration-300 calm:duration-0 ${i < happened ? 'bg-white' : 'bg-black/30'} ${i < said ? 'border-white shadow-[0_0_0_2px_rgb(var(--l)/0.55)]' : 'border-white/15'}`}
					style={{ transitionDelay: `${(i % 10) * 12}ms` }}
				/>
			))}
		</div>
	);
}

/** The ten bands: the line is what we said, the bar what happened. Pressing one opens it. */
function Bands({ bins, at, onPick, label }) {
	const onKeyDown = (event) => {
		const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
		if (!step) return;
		event.preventDefault();
		const next = (at + step + bins.length) % bins.length;
		onPick(next);
		event.currentTarget.querySelectorAll('button')[next].focus();
	};
	return (
		<div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="flex h-60 gap-1 sm:gap-2">
			{bins.map((bin, i) => (
				<button
					key={bin.from}
					type="button"
					role="radio"
					aria-checked={i === at}
					tabIndex={i === at ? 0 : -1}
					aria-label={`${percent(bin.from)} to ${percent(bin.to)}: happened ${percent(bin.happened)}`}
					onClick={() => onPick(i)}
					className="group flex min-w-0 flex-1 flex-col rounded-lg"
				>
					<span className={`relative w-full flex-1 overflow-hidden rounded-lg border transition-colors ${i === at ? 'border-white/70 bg-white/10' : 'border-white/10 bg-white/4 group-hover:bg-white/8'}`}>
						<span
							className={`absolute inset-x-0 bottom-0 transition-[height,background-color] duration-300 calm:duration-0 ${i === at ? 'bg-best shadow-[0_0_30px_rgb(199_125_255/0.6)]' : 'bg-best/45 group-hover:bg-best/65'}`}
							style={{ height: `${bin.happened * 100}%` }}
						/>
						<span className="absolute inset-x-0 h-0.5 bg-white transition-[bottom] duration-300 calm:duration-0" style={{ bottom: `${bin.said * 100}%` }} />
					</span>
					<span className={`mt-2 text-[11px] tabular-nums sm:text-[13px] ${i === at ? 'font-bold text-white' : 'text-text-2'}`}>
						{Math.round(bin.from * 100)}
						<span className="max-sm:hidden">–{Math.round(bin.to * 100)}</span>
					</span>
				</button>
			))}
		</div>
	);
}

/** "Of passes we rated 60 to 70%, 69% happened." for every band, on races never seen before. */
export default function Promise({ card }) {
	const [kind, setKind] = useState('passes');
	const [picked, setPicked] = useState({});
	const { bins } = card[kind];
	const at = picked[kind] ?? firstBand(bins);
	const bin = bins[at];
	const words = KINDS[kind];
	const big = 'font-hero font-black tracking-[-0.03em]';
	return (
		<TeamSurface color={VIOLET} kind="plate" bodyClass="p-5 sm:p-8 lg:p-10">
			<Tabs as="choice" label="What the chance was for" items={Object.entries(KINDS).map(([value, { tab }]) => ({ value, label: tab }))} value={kind} onChange={setKind} />
			<div className="mt-7 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto]">
				<div aria-live="polite">
					<p className="text-lg font-semibold sm:text-xl">
						{words.of} <span className="whitespace-nowrap tabular-nums">{percent(bin.from)} to {percent(bin.to)}</span>{words.to ? ` ${words.to}` : ','}
					</p>
					<p className={`${big} mt-1 text-[clamp(84px,15vw,210px)] leading-[0.86] [text-shadow:0_8px_40px_rgb(0_0_0/0.45)]`}>
						<SlotNumber className="justify-start!">{percent(bin.happened)}</SlotNumber>
					</p>
					<p className={`${big} mt-1 text-3xl uppercase sm:text-4xl`}>{words.did}</p>
					<p className="mt-5 max-w-xl rounded-2xl bg-black/45 px-4 py-3 text-[15px] leading-relaxed">
						{verdict(bin)} {bin.count >= 100 && `That is ${count(bin.count)} cases, with an average promise of ${percent(bin.said)}.`}
					</p>
				</div>
				<div className="lg:pt-2">
					<Hundred bin={bin} />
					<p className="mt-3 text-[13px] text-white/85 lg:max-w-[240px]">Filled: it happened, in a hundred. Ringed: what we said.</p>
				</div>
			</div>
			<div className="mt-9">
				<Bands key={kind} bins={bins} at={at} onPick={(i) => setPicked({ ...picked, [kind]: i })} label="Chance we gave, in percent" />
				<p className="mt-3 text-[13px] text-white/85">
					Chance we gave, in percent. The bar is how often it came true, the white line what we said. A perfect model has every bar ending at its line. {words.what}
				</p>
			</div>
		</TeamSurface>
	);
}
