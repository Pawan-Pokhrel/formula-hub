/** A few figures side by side. `items` are [label, value]; a missing value is a dash, never zero. */
export default function Figures({ items, className = 'grid-cols-2 sm:grid-cols-4' }) {
	return (
		<dl className={`grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 ${className}`}>
			{items.map(([label, value]) => (
				<div key={label} className="flex flex-col-reverse justify-end bg-[#0d0d10] px-4 py-4 md:px-5">
					<dt className="mt-1 text-[13px] text-text-2">{label}</dt>
					<dd className="text-2xl font-bold tabular-nums md:text-[28px]">{value ?? '–'}</dd>
				</div>
			))}
		</dl>
	);
}

/** Facts as lines: `items` are [label, value]. Empty ones are left out. */
export function Facts({ items }) {
	return (
		<dl className="divide-y divide-white/10">
			{items
				.filter(([, value]) => value !== null && value !== undefined && value !== '')
				.map(([label, value]) => (
					<div key={label} className="flex items-baseline justify-between gap-6 py-3">
						<dt className="shrink-0 text-[15px] text-text-2">{label}</dt>
						<dd className="text-right text-[15px] font-semibold">{value}</dd>
					</div>
				))}
		</dl>
	);
}
