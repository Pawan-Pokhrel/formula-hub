const UNITS = [
	['year', 31_536_000],
	['month', 2_592_000],
	['week', 604_800],
	['day', 86_400],
	['hour', 3_600],
	['minute', 60],
];
const words = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

/** "3 hours ago", "yesterday". */
export function timeAgo(date, now = Date.now()) {
	const seconds = (new Date(date).getTime() - now) / 1000;
	if (!Number.isFinite(seconds)) return '';
	const [unit, size] = UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? [];
	return unit ? words.format(Math.round(seconds / size), unit) : 'just now';
}
