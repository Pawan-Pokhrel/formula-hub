import { FLAG_LABEL, FLAG_ORDER, flagType } from '@/lib/track/flags';
import { FaFlag } from 'react-icons/fa';

const TONE = {
	Red: 'border-red-500/50 bg-red-600/20 text-red-300',
	SC: 'border-yellow-500/50 bg-yellow-500/20 text-yellow-300',
	VSC: 'border-yellow-500/40 bg-yellow-500/15 text-yellow-300',
	DoubleYellow: 'border-yellow-400/40 bg-yellow-400/10 text-yellow-200',
	Yellow: 'border-yellow-400/30 bg-yellow-400/10 text-yellow-200',
};

/** "Yellow flag, sectors 3 and 7" for every kind of flag out on this lap. */
function describe(flags) {
	return FLAG_ORDER.map((type) => {
		const same = flags.filter((f) => flagType(f) === type);
		if (!same.length) return null;
		const sectors = [...new Set(same.map((f) => f.sector).filter(Boolean))].sort((a, b) => a - b);
		if (!sectors.length) return FLAG_LABEL[type];
		const last = sectors.pop();
		const place = sectors.length ? `sectors ${sectors.join(', ')} and ${last}` : `sector ${last}`;
		return `${FLAG_LABEL[type]}, ${place}`;
	}).filter(Boolean);
}

/** Always takes one line, so the page does not jump when a flag comes out. */
export default function FlagBanner({ currentFlags }) {
	const [main, ...others] = describe(currentFlags || []);
	const tone = TONE[flagType(currentFlags?.[0])] || 'border-white/10 bg-black/35 text-gray-400';

	return (
		<div
			className={`flex min-h-11 flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border px-4 py-2 text-center text-sm transition-colors duration-200 ${tone}`}
		>
			<span className="flex items-center gap-2 font-bold tracking-wide">
				<FaFlag aria-hidden="true" className="text-xs" />
				{main || 'No flags on this lap'}
			</span>
			{others.map((text) => (
				<span key={text} className="text-xs text-yellow-200/90">
					{text}
				</span>
			))}
		</div>
	);
}
