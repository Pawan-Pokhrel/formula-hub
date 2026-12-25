/**
 * The two keys to compare. Someone who isn't in the chosen season is replaced by the
 * best placed one who isn't already on the other side.
 */
export function pickPair(keys, left, right) {
	const hasLeft = keys.includes(left);
	const hasRight = keys.includes(right) && !(hasLeft && right === left);
	const a = hasLeft ? left : (keys.find((k) => !(hasRight && k === right)) ?? '');
	const b = hasRight ? right : (keys.find((k) => k !== a) ?? '');
	return [a, b];
}

/** 'left', 'right', 'tie', or null when either value is missing. */
export function winner({ lv, rv, higherIsBetter }) {
	if (lv == null || rv == null) return null;
	if (lv === rv) return 'tie';
	return lv > rv === higherIsBetter ? 'left' : 'right';
}

const NOT_CLASSIFIED = { D: 'DSQ', E: 'DSQ', F: 'DNQ', N: 'NC', W: 'DNS' };

export function isClassified(car) {
	return /^\d+$/.test(car?.position_text ?? '');
}

/** "P3", or why there is no place: "DNF", "DSQ", "DNS". */
export function finishLabel(car) {
	if (!car) return '-';
	if (isClassified(car)) return `P${car.position_text}`;
	return NOT_CLASSIFIED[car.position_text] || 'DNF';
}

/** "P3", or "Pit lane", which official results write as 0. */
export function gridLabel(car) {
	if (car?.grid_position == null) return '-';
	return car.grid_position > 0 ? `P${car.grid_position}` : 'Pit lane';
}

function gapToWinnerSec(car) {
	if (car.position === 1) return 0;
	if (!car.time || !/^\+?[\d:.]+$/.test(car.time)) return null;
	return car.time
		.replace('+', '')
		.split(':')
		.reduce((total, part) => total * 60 + Number(part), 0);
}

/** Official gap between two classified cars: seconds, else laps, else places. */
export function raceGap(ahead, behind) {
	const a = gapToWinnerSec(ahead);
	const b = gapToWinnerSec(behind);
	if (a != null && b != null) {
		const sec = b - a;
		return sec < 60 ? `${sec.toFixed(3)}s` : `${Math.floor(sec / 60)}m ${(sec % 60).toFixed(3)}s`;
	}
	const laps = (ahead.laps ?? 0) - (behind.laps ?? 0);
	if (laps > 0) return `${laps} ${laps === 1 ? 'lap' : 'laps'}`;
	const places = behind.position - ahead.position;
	return `${places} ${places === 1 ? 'place' : 'places'}`;
}
