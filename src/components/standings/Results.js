import { resultKind, resultText } from '@/lib/season';

const LOOKS = {
	win: 'bg-gold text-black',
	podium: 'bg-white/85 text-black',
	points: 'bg-white/18 text-white',
	finish: 'bg-white/8 text-white/80',
	out: 'border border-red-400/60 text-red-200',
};

/** One finish as a small chip: gold for a win, bright for a podium, outlined when out. */
export function ResultChip({ item, className = '' }) {
	const kind = resultKind(item);
	if (!kind) return <span className={`text-white/50 ${className}`}>–</span>;
	return (
		<span className={`inline-grid h-6 min-w-7 place-items-center rounded-md px-1 text-xs font-bold tabular-nums ${LOOKS[kind]} ${className}`}>
			{resultText(item.finish_text)}
		</span>
	);
}

/** The last few results, oldest first. A team shows its best car. */
export function RecentResults({ items, className = '' }) {
	return (
		<span className={`flex gap-1 ${className}`}>
			<span className="sr-only">Last results: </span>
			{items.map((item) => {
				const best = item.finishes ? { ...item, finish: item.finishes[0] ?? null, finish_text: item.finishes[0] ? String(item.finishes[0]) : 'R' } : item;
				return <ResultChip key={item.round} item={best} />;
			})}
		</span>
	);
}
