/** The most serious flag first. */
export const FLAG_ORDER = ['Red', 'SC', 'VSC', 'DoubleYellow', 'Yellow'];

export const FLAG_LABEL = {
	Red: 'Red flag',
	SC: 'Safety car',
	VSC: 'Virtual safety car',
	DoubleYellow: 'Double yellow flag',
	Yellow: 'Yellow flag',
};

/** Older stored races write "RED" and "YELLOW". */
export function flagType(flag) {
	const name = String(flag?.type || '').toLowerCase();
	return FLAG_ORDER.find((type) => type.toLowerCase() === name) || null;
}

/** Where a yellow is, or '' when it covers the whole track or the place is unknown. */
export function flagPlace(flag) {
	return flag?.sector ? `Sector ${flag.sector}` : '';
}

/** Flags out at some point on this lap, most serious first. */
export function flagsOnLap(flags, lap) {
	return (flags || [])
		.filter((f) => flagType(f) && f.lap && f.lap <= lap && lap <= (f.end_lap ?? f.lap))
		.sort((a, b) => FLAG_ORDER.indexOf(flagType(a)) - FLAG_ORDER.indexOf(flagType(b)));
}
