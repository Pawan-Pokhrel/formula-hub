/**
 * Pictures of circuits and countries. The facts about a circuit (id, name, place, country,
 * laps) come from the server, which keeps them in app/f1/circuits.py.
 */

/** Outlines drawn from our own replays: scripts/circuit_outlines.py in the backend. */
const OUTLINES = new Set(
	`albert_park americas bahrain baku catalunya hungaroring imola interlagos istanbul jeddah
	losail marina_bay miami monaco monza portimao red_bull_ring ricard rodriguez silverstone
	sochi spa suzuka villeneuve yas_marina zandvoort`.split(/\s+/)
);

/** Circuits we have no replay of. Theirs is a picture, not a line. */
const PICTURES = new Set(['madring', 'shanghai', 'vegas']);

const idOf = (race) =>
	typeof race === 'string' ? race : (race?.circuit?.circuit_id ?? race?.circuit_id);

/**
 * Takes a circuit id, or anything the server sends about a race. Null when we have neither,
 * instead of showing another circuit.
 */
export function getCircuitOutline(race) {
	const id = idOf(race);
	return OUTLINES.has(id) ? `/images/circuits/${id}.svg` : null;
}

export function getCircuitDrawing(race) {
	const id = idOf(race);
	if (PICTURES.has(id)) return `/images/circuits/${id}.avif`;
	return getCircuitOutline(id);
}

/** Country, as the server spells it, to the name of our flag file. */
const FLAGS = {
	Australia: 'aus',
	Austria: 'aut',
	Azerbaijan: 'aze',
	Bahrain: 'bhr',
	Belgium: 'bel',
	Brazil: 'bra',
	Canada: 'can',
	China: 'chn',
	France: 'fra',
	Germany: 'ger',
	Hungary: 'hun',
	Italy: 'ita',
	India: 'ind',
	Japan: 'jpn',
	Korea: 'kor',
	Malaysia: 'mys',
	Mexico: 'mex',
	Monaco: 'mon',
	Netherlands: 'ned',
	Portugal: 'por',
	Qatar: 'qat',
	Russia: 'rus',
	'Saudi Arabia': 'sau',
	Singapore: 'sgp',
	Spain: 'esp',
	Turkey: 'tur',
	'United Arab Emirates': 'uae',
	'United Kingdom': 'gbr',
	'United States': 'usa',
	// Spellings in replays stored before the server had one.
	'Abu Dhabi': 'uae',
	'Great Britain': 'gbr',
	UAE: 'uae',
	UK: 'gbr',
	USA: 'usa',
};

/** Null when we have no flag of that country. */
export function getCountryCode(country) {
	return FLAGS[country] ?? null;
}
