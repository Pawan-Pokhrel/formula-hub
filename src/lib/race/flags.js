/** The most serious flag first. */
export const FLAG_ORDER = ['Red', 'SC', 'VSC', 'DoubleYellow', 'Yellow'];

/** Older stored races write "RED" and "YELLOW". */
export function flagType(flag) {
	const name = String(flag?.type || '').toLowerCase();
	return FLAG_ORDER.find((type) => type.toLowerCase() === name) || null;
}
