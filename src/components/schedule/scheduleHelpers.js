const COUNTRY_CODE_MAP = {
	australia: 'aus',
	bahrain: 'bhr',
	belgium: 'bel',
	canada: 'can',
	china: 'chn',
	austria: 'aut',
	france: 'fra',
	germany: 'ger',
	hungary: 'hun',
	italy: 'ita',
	japan: 'jpn',
	mexico: 'mex',
	'mexico city': 'mex',
	monaco: 'mon',
	netherlands: 'ned',
	qatar: 'qat',
	russia: 'rus',
	saudi: 'sau',
	'saudi arabia': 'sau',
	singapore: 'sgp',
	spain: 'esp',
	uae: 'uae',
	'united arab emirates': 'uae',
	'abu dhabi': 'uae',
	'great britain': 'gbr',
	unitedkingdom: 'gbr',
	'united kingdom': 'gbr',
	uk: 'gbr',
	usa: 'usa',
	us: 'usa',
	'united states': 'usa',
	brazil: 'bra',
	azerbaijan: 'aze',
};

export function getCountryCode(country) {
	if (!country) return null;
	const normalized = String(country).trim().toLowerCase();
	if (COUNTRY_CODE_MAP[normalized]) return COUNTRY_CODE_MAP[normalized];
	const compact = normalized.replace(/\s+/g, '');
	if (COUNTRY_CODE_MAP[compact]) return COUNTRY_CODE_MAP[compact];
	return normalized.slice(0, 3);
}

export function getTrackImagePath(race) {
	const name = (race?.event || race?.race_name || '').trim();
	if (!name) return null;

	const firstTokenRaw = name.split(/\s+/)[0].toLowerCase();
	let token = firstTokenRaw.replace(/[^\p{L}\p{N}]/gu, '');
	if (!token) return null;

	// The circuit asset for Sao Paulo is stored as "são.png".
	if (token === 'sao' || token === 'saopaulo') token = 'são';

	return `/images/circuits/${token}.png`;
}

export function parseRaceDateTime(dateValue, timeValue) {
	const candidates = [];

	if (dateValue) candidates.push(String(dateValue));
	if (timeValue && String(timeValue).includes('T'))
		candidates.push(String(timeValue));

	if (dateValue && timeValue && !String(timeValue).includes('T')) {
		const datePart =
			String(dateValue).includes('T') ?
				String(dateValue).split('T')[0]
			:	String(dateValue);
		const rawTime =
			String(timeValue).startsWith('T') ?
				String(timeValue).slice(1)
			:	String(timeValue);
		candidates.push(`${datePart}T${rawTime}`);
		if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(rawTime)) {
			candidates.push(`${datePart}T${rawTime}Z`);
		}
	}

	for (const candidate of candidates) {
		const parsed = new Date(candidate);
		if (!Number.isNaN(parsed.getTime())) return parsed;
	}

	return null;
}
