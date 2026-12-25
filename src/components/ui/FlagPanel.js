const FLAGS = {
	yellow: ['Yellow flag', 'bg-flag-yellow text-black'],
	double_yellow: ['Double yellow', 'bg-flag-yellow text-black'],
	sc: ['Safety car', 'bg-flag-sc text-black'],
	vsc: ['Virtual safety car', 'bg-flag-sc text-black'],
	red: ['Red flag', 'bg-flag-red text-white'],
	green: ['Green flag', 'bg-flag-green text-black'],
};

/** A flag as a full-width panel with its words (signature 8): flashes three times, then solid. */
export default function FlagPanel({ flag, detail, className = '' }) {
	const [words, look] = FLAGS[flag] ?? [];
	if (!words) return null;
	return (
		<div role="status" key={flag} className={`flag-panel flex items-center justify-center gap-3 rounded-xl px-4 py-2 text-sm font-bold ${look} ${className}`}>
			<span>{words}</span>
			{detail && <span className="font-medium opacity-80">{detail}</span>}
		</div>
	);
}
