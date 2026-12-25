'use client';

const TICKER_ITEMS = [
	{ label: 'SEC 1', value: '28.114' },
	{ label: 'SEC 2', value: '31.802' },
	{ label: 'SEC 3', value: '24.559' },
	{ label: 'GAP', value: '+0.412' },
	{ label: 'TOP SPEED', value: '341 KM/H' },
	{ label: 'TYRE DELTA', value: '-0.8 / LAP' },
	{ label: 'PIT WINDOW', value: 'L18 - L24' },
	{ label: 'DRS ZONES', value: '3 ACTIVE' },
];

export default function TelemetryTicker() {
	const items = [...TICKER_ITEMS, ...TICKER_ITEMS];

	return (
		<div className="relative z-10 w-full overflow-hidden border-y border-white/10 bg-black/60 backdrop-blur-sm">
			<div className="absolute left-0 top-0 z-10 flex h-full items-center gap-2 bg-black/80 px-4 backdrop-blur-md">
				<span className="relative flex h-2 w-2">
					<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
					<span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
				</span>
				<span className="text-xs font-bold uppercase tracking-[0.3em] text-red-400">
					Live feed
				</span>
			</div>

			<div className="flex w-max animate-ticker py-3">
				{items.map((item, idx) => (
					<div
						key={`${item.label}-${idx}`}
						className="flex items-center gap-3 whitespace-nowrap px-8 text-sm"
					>
						<span className="font-bold uppercase tracking-[0.2em] text-zinc-500">
							{item.label}
						</span>
						<span className="font-mono text-base font-bold tabular-nums text-zinc-100">
							{item.value}
						</span>
						<span className="ml-5 h-1 w-1 rounded-full bg-white/15" />
					</div>
				))}
			</div>
		</div>
	);
}
