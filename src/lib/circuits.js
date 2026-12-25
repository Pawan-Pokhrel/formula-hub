/**
 * Pictures of circuits and countries. The facts about a circuit (id, name, place, country,
 * laps) come from the server, which keeps them in app/f1/circuits.py.
 */

/** Circuits we have a drawing of, by id. The others show none instead of another circuit's. */
const DRAWN = new Set([
	'albert_park',
	'americas',
	'bahrain',
	'baku',
	'catalunya',
	'hungaroring',
	'interlagos',
	'jeddah',
	'losail',
	'madring',
	'marina_bay',
	'miami',
	'monaco',
	'monza',
	'red_bull_ring',
	'rodriguez',
	'shanghai',
	'silverstone',
	'spa',
	'suzuka',
	'vegas',
	'villeneuve',
	'yas_marina',
	'zandvoort',
]);

/** Takes anything the server sends about a race: a race, an event, or a race replay. */
export function getCircuitDrawing(race) {
	const id = race?.circuit?.circuit_id ?? race?.circuit_id;
	return DRAWN.has(id) ? `/images/circuits/${id}.avif` : null;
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
	Japan: 'jpn',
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
