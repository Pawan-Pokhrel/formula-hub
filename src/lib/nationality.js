/** Where a driver is from. `words` are what else people type for that country. */
const COUNTRIES = {
	australian: { country: 'Australia', flag: 'aus' },
	argentine: { country: 'Argentina', flag: 'arg' },
	brazilian: { country: 'Brazil', flag: 'bra' },
	british: { country: 'United Kingdom', flag: 'gbr', words: 'great britain uk england' },
	canadian: { country: 'Canada', flag: 'can' },
	dutch: { country: 'Netherlands', flag: 'ned', words: 'holland' },
	finnish: { country: 'Finland', flag: 'fin' },
	french: { country: 'France', flag: 'fra' },
	german: { country: 'Germany', flag: 'ger' },
	italian: { country: 'Italy', flag: 'ita' },
	mexican: { country: 'Mexico', flag: 'mex' },
	'monégasque': { country: 'Monaco', flag: 'mon' },
	monacan: { country: 'Monaco', flag: 'mon' },
	'new zealander': { country: 'New Zealand', flag: 'nzl', words: 'nz' },
	spanish: { country: 'Spain', flag: 'esp' },
	thai: { country: 'Thailand', flag: 'tha' },
	'thai-british': { country: 'Thailand', flag: 'tha', words: 'britain' },
};

/** { country, flag, words }; the nationality itself and no flag when we don't know it. */
export function origin(nationality) {
	return COUNTRIES[String(nationality || '').trim().toLowerCase()] ?? { country: nationality || null, flag: null };
}
