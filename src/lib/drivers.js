import { SHOW_PHOTOS } from './images.js';
import { CURRENT_SEASON, getTeam, getTeamColor, getTeamName } from './teams.js';

/**
 * Every driver of the current grid, and the one announced for 2027: the one place for a
 * driver's name, code, number and team. `number` is their own number and `numbers` the
 * seasons they raced with another one. Number 1 belongs to the champion only if they ask
 * for it: Norris did for 2026, and nobody runs it in 2027.
 */
const DRIVERS = [
	{
		slug: 'max-verstappen',
		code: 'VER',
		number: 3,
		fullName: 'Max Verstappen',
		teams: { 2026: 'red_bull', 2027: 'red_bull' },
		nationality: 'Dutch',
		birthDate: '1997-09-30',
		placeOfBirth: 'Hasselt, Belgium',
	},
	{
		slug: 'isack-hadjar',
		code: 'HAD',
		number: 6,
		fullName: 'Isack Hadjar',
		teams: { 2026: 'red_bull', 2027: 'red_bull' },
		nationality: 'French',
		birthDate: '2004-09-28',
		placeOfBirth: 'Paris, France',
	},
	{
		slug: 'george-russell',
		code: 'RUS',
		number: 63,
		fullName: 'George Russell',
		teams: { 2026: 'mercedes', 2027: 'mercedes' },
		nationality: 'British',
		birthDate: '1998-02-15',
		placeOfBirth: "King's Lynn, United Kingdom",
	},
	{
		slug: 'kimi-antonelli',
		code: 'ANT',
		number: 12,
		fullName: 'Kimi Antonelli',
		aliases: ['Andrea Kimi Antonelli'],
		image: 'andant',
		teams: { 2026: 'mercedes', 2027: 'mercedes' },
		nationality: 'Italian',
		birthDate: '2006-08-25',
		placeOfBirth: 'Bologna, Italy',
	},
	{
		slug: 'lewis-hamilton',
		code: 'HAM',
		number: 44,
		fullName: 'Lewis Hamilton',
		teams: { 2026: 'ferrari', 2027: 'ferrari' },
		nationality: 'British',
		birthDate: '1985-01-07',
		placeOfBirth: 'Stevenage, United Kingdom',
	},
	{
		slug: 'charles-leclerc',
		code: 'LEC',
		number: 16,
		fullName: 'Charles Leclerc',
		teams: { 2026: 'ferrari', 2027: 'ferrari' },
		nationality: 'Monacan',
		birthDate: '1997-10-16',
		placeOfBirth: 'Monte Carlo, Monaco',
	},
	{
		slug: 'lando-norris',
		code: 'NOR',
		number: 4,
		numbers: { 2026: 1 },
		fullName: 'Lando Norris',
		teams: { 2026: 'mclaren', 2027: 'mclaren' },
		nationality: 'British',
		birthDate: '1999-11-13',
		placeOfBirth: 'Bristol, United Kingdom',
	},
	{
		slug: 'oscar-piastri',
		code: 'PIA',
		number: 81,
		fullName: 'Oscar Piastri',
		teams: { 2026: 'mclaren', 2027: 'mclaren' },
		nationality: 'Australian',
		birthDate: '2001-04-06',
		placeOfBirth: 'Melbourne, Australia',
	},
	{
		slug: 'fernando-alonso',
		code: 'ALO',
		number: 14,
		fullName: 'Fernando Alonso',
		teams: { 2026: 'aston_martin', 2027: 'aston_martin' },
		nationality: 'Spanish',
		birthDate: '1981-07-29',
		placeOfBirth: 'Oviedo, Spain',
	},
	{
		slug: 'lance-stroll',
		code: 'STR',
		number: 18,
		fullName: 'Lance Stroll',
		teams: { 2026: 'aston_martin', 2027: 'aston_martin' },
		nationality: 'Canadian',
		birthDate: '1998-10-29',
		placeOfBirth: 'Montreal, Canada',
	},
	{
		slug: 'carlos-sainz',
		code: 'SAI',
		number: 55,
		fullName: 'Carlos Sainz',
		teams: { 2026: 'williams', 2027: 'williams' },
		nationality: 'Spanish',
		birthDate: '1994-09-01',
		placeOfBirth: 'Madrid, Spain',
	},
	{
		slug: 'alexander-albon',
		code: 'ALB',
		number: 23,
		fullName: 'Alexander Albon',
		teams: { 2026: 'williams', 2027: 'williams' },
		nationality: 'Thai-British',
		birthDate: '1996-03-23',
		placeOfBirth: 'London, United Kingdom',
	},
	{
		slug: 'pierre-gasly',
		code: 'GAS',
		number: 10,
		fullName: 'Pierre Gasly',
		teams: { 2026: 'alpine', 2027: 'alpine' },
		nationality: 'French',
		birthDate: '1996-02-07',
		placeOfBirth: 'Rouen, France',
	},
	{
		slug: 'franco-colapinto',
		code: 'COL',
		number: 43,
		fullName: 'Franco Colapinto',
		teams: { 2026: 'alpine', 2027: 'alpine' },
		nationality: 'Argentine',
		birthDate: '2003-05-27',
		placeOfBirth: 'Pilar, Argentina',
	},
	{
		slug: 'esteban-ocon',
		code: 'OCO',
		number: 31,
		fullName: 'Esteban Ocon',
		teams: { 2026: 'haas' },
		nationality: 'French',
		birthDate: '1996-09-17',
		placeOfBirth: 'Evreux, France',
	},
	{
		slug: 'oliver-bearman',
		code: 'BEA',
		number: 87,
		fullName: 'Oliver Bearman',
		teams: { 2026: 'haas', 2027: 'haas' },
		nationality: 'British',
		birthDate: '2005-05-08',
		placeOfBirth: 'Chelmsford, United Kingdom',
	},
	{
		slug: 'liam-lawson',
		code: 'LAW',
		number: 30,
		fullName: 'Liam Lawson',
		teams: { 2026: 'rb', 2027: 'rb' },
		nationality: 'New Zealander',
		birthDate: '2002-02-11',
		placeOfBirth: 'Hastings, New Zealand',
	},
	{
		slug: 'arvid-lindblad',
		code: 'LIN',
		number: 41,
		fullName: 'Arvid Lindblad',
		teams: { 2026: 'rb', 2027: 'rb' },
		nationality: 'British',
		birthDate: '2007-08-08',
		placeOfBirth: 'Surrey, United Kingdom',
	},
	{
		slug: 'nico-hulkenberg',
		code: 'HUL',
		number: 27,
		fullName: 'Nico Hülkenberg',
		teams: { 2026: 'audi', 2027: 'audi' },
		nationality: 'German',
		birthDate: '1987-08-19',
		placeOfBirth: 'Emmerich am Rhein, Germany',
	},
	{
		slug: 'gabriel-bortoleto',
		code: 'BOR',
		number: 5,
		fullName: 'Gabriel Bortoleto',
		teams: { 2026: 'audi', 2027: 'audi' },
		nationality: 'Brazilian',
		birthDate: '2004-10-14',
		placeOfBirth: 'Sao Paulo, Brazil',
	},
	{
		slug: 'sergio-perez',
		code: 'PER',
		number: 11,
		fullName: 'Sergio Pérez',
		teams: { 2026: 'cadillac', 2027: 'cadillac' },
		nationality: 'Mexican',
		birthDate: '1990-01-26',
		placeOfBirth: 'Guadalajara, Mexico',
	},
	{
		slug: 'valtteri-bottas',
		code: 'BOT',
		number: 77,
		fullName: 'Valtteri Bottas',
		teams: { 2026: 'cadillac', 2027: 'cadillac' },
		nationality: 'Finnish',
		birthDate: '1989-08-28',
		placeOfBirth: 'Nastola, Finland',
	},
	{
		// Announced for 2027. Stage 7 checks this entry before the new season starts.
		slug: 'rafael-camara',
		code: 'CAM',
		number: 50,
		fullName: 'Rafael Câmara',
		teams: { 2027: 'haas' },
		nationality: 'Brazilian',
	},
];

/** The drivers of one season, with the number and team they had in it. */
export function getDrivers(season = CURRENT_SEASON) {
	return DRIVERS.filter((driver) => driver.teams[season]).map((driver) => {
		const team = getTeam(driver.teams[season], season);
		return {
			...driver,
			number: driver.numbers?.[season] ?? driver.number,
			teamId: team.id,
			teamName: team.name,
			teamColor: team.color,
		};
	});
}

export const CURRENT_DRIVERS = getDrivers();

export function getDriverBySlug(slug) {
	return CURRENT_DRIVERS.find((driver) => driver.slug === slug) || null;
}

const plain = (name) =>
	String(name || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

const NAME_BY_SPELLING = new Map(
	DRIVERS.flatMap(({ fullName, aliases = [] }) =>
		[fullName, ...aliases].map((name) => [plain(name), fullName])
	)
);

/** The one spelling we show. A driver who isn't in this file keeps the name we were given. */
export function getDriverName(name) {
	return NAME_BY_SPELLING.get(plain(name)) ?? name;
}

// Head shots we have, by code: public/images/drivers and, at 96 px, public/images/faces.
const HEAD_SHOTS = new Set(
	'ALB ALO ANT BEA BOR BOT COL GAS HAD HAM HUL LAW LEC LIN NOR OCO PER PIA RUS SAI STR TSU VER'.split(' ')
);

function headShot(folder, code) {
	const wanted = String(code || '').toUpperCase();
	return SHOW_PHOTOS && HEAD_SHOTS.has(wanted) ? `/images/${folder}/${wanted}.avif` : null;
}

/** Head shot, by three-letter code. Null when we have no photo of that driver. */
export function getDriverImagePath(code) {
	return headShot('drivers', code);
}

/** The same at 96 px, for anything shown at 48 px or less. */
export function getDriverFace(code) {
	return headShot('faces', code);
}

/** Large 2026 picture in team kit, by three-letter code. Null for anyone not in the 2026 grid. */
export function getDriverCardImage(code) {
	const wanted = String(code || '').toUpperCase();
	const driver = getDrivers(2026).find((candidate) => candidate.code === wanted);
	if (!driver || !SHOW_PHOTOS) return null;
	const words = driver.slug.split('-');
	const name = driver.image ?? words[0].slice(0, 3) + words.at(-1).slice(0, 3);
	return `/images/drivers/2026${getTeam(driver.teamId, 2026).car}${name}01right.avif`;
}

/**
 * Gives every row in an API answer our spelling of driver and team, and our team colour.
 * The sources disagree: "Red Bull", "Red Bull Racing", "Andrea Kimi Antonelli".
 */
export function withOurNames(value, year = CURRENT_SEASON) {
	if (Array.isArray(value)) {
		return value[0] && typeof value[0] === 'object' ?
				value.map((item) => withOurNames(item, year))
			:	value;
	}
	if (!value || typeof value !== 'object') return value;
	const row = Object.fromEntries(
		Object.entries(value).map(([key, item]) => [key, withOurNames(item, year)])
	);
	if (row.driver_name) row.driver_name = getDriverName(row.driver_name);
	if (row.team_name) {
		if ('team_color' in row) {
			row.team_color = getTeamColor(row.team_name, year, row.team_color);
		}
		row.team_name = getTeamName(row.team_name, year);
	}
	return row;
}

/** The same for the `drivers` of a stored race, which are keyed by code. */
export function withOurDrivers(race, year) {
	if (!race?.drivers) return race;
	const drivers = Object.fromEntries(
		Object.entries(race.drivers).map(([code, info]) => [
			code,
			{
				...info,
				full_name: getDriverName(info.full_name),
				team: getTeamName(info.team, year),
				color: getTeamColor(info.team, year, info.color),
			},
		])
	);
	return { ...race, drivers };
}
