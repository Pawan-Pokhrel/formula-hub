/** Words and numbers for the scorecard of the models (/models). */
export const percent = (share) => `${Math.round(share * 100)}%`;
export const count = (number) => number.toLocaleString('en-GB');

/** A band with fewer cases than this says little by itself, and the page says so. */
export const FEW = 100;

/** The band a visitor sees first: 60 to 70%, or the last one there is. */
export const firstBand = (bins) => Math.max(0, bins.findIndex((bin) => bin.from === 0.6));

/** How a promise compares with what happened. */
export function verdict({ said, happened, count: cases }) {
	const off = Math.round(happened * 100) - Math.round(said * 100);
	if (cases < FEW) return `Only ${cases} cases, so take this one lightly.`;
	// Two standard errors: a smaller difference can be luck.
	const luck = 200 * Math.sqrt((said * (1 - said)) / cases);
	if (Math.abs(off) <= Math.max(2, luck)) return 'As good as its word, as far as this many cases can tell.';
	return off > 0 ? `Too careful: it happened ${off} points more often than we said.` : `Too sure: it happened ${-off} points less often than we said.`;
}

/** Where the lap-time model beats "same as last lap", and where it does not. */
export const splitByWinner = (rows) => ({
	good: rows.filter((row) => row.mae < row.last_lap),
	bad: rows.filter((row) => row.mae >= row.last_lap),
});

export const seconds = (value) => `${value.toFixed(value < 10 ? 2 : 1)} s`;
