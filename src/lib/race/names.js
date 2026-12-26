/** "Max Verstappen" to "Verstappen", "Nyck de Vries" to "de Vries". */
export function surnameOf(name, fallback = '') {
	const words = String(name || '').trim().split(/\s+/);
	return (words.length > 1 ? words.slice(1).join(' ') : words[0]) || fallback;
}

/** For narrow places: a long double name keeps its last part. */
export const compact = (surname) => (surname.length > 12 && surname.includes(' ') ? surname.split(' ').at(-1) : surname);

export const ordinal = (n) => {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	return `${n}${teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')}`;
};

/** 78.149 to "1:18.149". */
export function lapTime(seconds, digits = 3) {
	if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '–';
	const all = Math.round(seconds * 10 ** digits);
	const minutes = Math.floor(all / (60 * 10 ** digits));
	const rest = (all / 10 ** digits - minutes * 60).toFixed(digits);
	return `${minutes}:${rest.padStart(digits + 3, '0')}`;
}

/** Race clock: 5026 to "1:23:46". */
export function clockTime(seconds) {
	const all = Math.max(0, Math.floor(seconds));
	const [h, m, s] = [Math.floor(all / 3600), Math.floor((all % 3600) / 60), all % 60];
	return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s).padStart(2, '0')}`;
}

export const gapText = (gap, digits = 1) => (gap === null || gap === undefined ? '' : `+${gap.toFixed(digits)}`);
