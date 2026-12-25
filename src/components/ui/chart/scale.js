/** Small sums for charts: round axis steps, broken lines and labels that don't collide. */

/** About `count` round numbers from `from` to `to`, such as 0, 100, 200. */
export function ticks(from, to, count = 5) {
	if (to === from) return [from];
	const rough = (to - from) / count;
	const size = 10 ** Math.floor(Math.log10(rough));
	const step = [1, 2, 5, 10].map((n) => n * size).find((n) => n >= rough) ?? size * 10;
	const found = [];
	for (let at = Math.ceil(from / step) * step; at <= to + step / 1e6; at += step) found.push(Number(at.toFixed(6)));
	return found;
}

/** Splits points into runs without a gap, so a missing value breaks the line. */
export function runs(points) {
	const found = [];
	let run = [];
	for (const point of points) {
		if (point.y === null || point.y === undefined) {
			if (run.length) found.push(run);
			run = [];
		} else run.push(point);
	}
	if (run.length) found.push(run);
	return found;
}

/** Moves labels apart until each has `room`, keeping their order and staying inside. */
export function spread(wanted, room, top, bottom) {
	const placed = wanted.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
	for (let i = 0; i < placed.length; i++) {
		placed[i].y = Math.max(placed[i].y, i ? placed[i - 1].y + room : top);
	}
	for (let i = placed.length - 1; i >= 0; i--) {
		placed[i].y = Math.min(placed[i].y, i < placed.length - 1 ? placed[i + 1].y - room : bottom);
	}
	return placed.sort((a, b) => a.index - b.index).map(({ y }) => y);
}
