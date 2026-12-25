const ENTRIES = [
	'VERSTAPPEN',
	'RED BULL',
	'LECLERC',
	'FERRARI',
	'HAMILTON',
	'NORRIS',
	'MCLAREN',
	'RUSSELL',
	'MERCEDES',
	'PIASTRI',
	'ALONSO',
	'ASTON MARTIN',
	'SAINZ',
	'WILLIAMS',
	'GASLY',
];

export default function DriverMarquee() {
	const items = [...ENTRIES, ...ENTRIES];

	return (
		<div className="relative z-10 w-full overflow-hidden border-y border-white/10 bg-black/40 py-4 backdrop-blur-sm">
			<div className="flex w-max animate-marquee gap-12">
				{items.map((label, idx) => (
					<span
						key={`${label}-${idx}`}
						className="whitespace-nowrap text-sm font-bold uppercase tracking-[0.3em] text-zinc-500 transition-colors hover:text-red-400"
					>
						{label}
					</span>
				))}
			</div>
		</div>
	);
}
