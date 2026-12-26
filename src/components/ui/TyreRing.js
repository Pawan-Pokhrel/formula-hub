const TYRES = {
	SOFT: ['S', 'Soft', 'var(--color-tyre-soft)'],
	MEDIUM: ['M', 'Medium', 'var(--color-tyre-medium)'],
	HARD: ['H', 'Hard', 'var(--color-tyre-hard)'],
	INTERMEDIATE: ['I', 'Intermediate', 'var(--color-tyre-inter)'],
	WET: ['W', 'Wet', 'var(--color-tyre-wet)'],
};

export const tyreColor = (compound) => TYRES[String(compound || '').toUpperCase()]?.[2] ?? 'rgb(255 255 255 / 0.4)';
export const tyreName = (compound) => TYRES[String(compound || '').toUpperCase()]?.[1] ?? 'Unknown tyre';
export const tyreLetter = (compound) => TYRES[String(compound || '').toUpperCase()]?.[0] ?? '?';

/** A tyre as a ring in its colour with its letter, and its age in laps beside it. */
export default function TyreRing({ compound, age, size = 22, className = '' }) {
	const [letter, name, color] = TYRES[String(compound || '').toUpperCase()] ?? ['?', 'Unknown tyre', 'rgb(255 255 255 / 0.4)'];
	const text = age === undefined || age === null ? name : `${name}, ${age} ${age === 1 ? 'lap' : 'laps'} old`;
	return (
		<span role="img" aria-label={text} title={text} className={`inline-flex items-center gap-1.5 ${className}`}>
			<span
				key={letter}
				aria-hidden
				className="tyre-ring grid shrink-0 place-items-center rounded-full bg-black/70 font-bold text-white"
				style={{ width: size, height: size, fontSize: Math.max(10, size * 0.48), lineHeight: 1, border: `${Math.max(2, size * 0.12)}px solid ${color}` }}
			>
				{letter}
			</span>
			{age !== undefined && age !== null && (
				<span aria-hidden className="min-w-[2ch] text-[13px] tabular-nums text-white/80">
					{age}
				</span>
			)}
		</span>
	);
}
