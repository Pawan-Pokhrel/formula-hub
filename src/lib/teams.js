/**
 * Every team, by season: the one place for a team's id, name, colour, address and pictures.
 * The server keeps the same ids and colours in app/f1/teams.py.
 */

import { SHOW_PHOTOS } from './images.js';

export const CURRENT_SEASON = 2026;
/** The season our photos of drivers and cars are from. It stays when CURRENT_SEASON moves on. */
export const PHOTO_SEASON = 2026;

export const NO_TEAM_COLOR = '#6B7280';

/**
 * `id` is Jolpica's id, `code` names the logo file and `car` the car and driver pictures.
 * A team that changed its name or colour has one entry for each period, newest first.
 * Without a `car` we have no pictures of it, and show none instead of another team's.
 */
const TEAMS = [
	{ id: 'alpine', code: 'alp', name: 'Alpine', color: '#FF87BC', since: 2021, slug: 'alpine', car: 'alpine', aliases: ['Alpine F1 Team', 'BWT Alpine F1 Team', 'BTWT Alpine F1 Team'] },
	{ id: 'aston_martin', code: 'ast', name: 'Aston Martin', color: '#229971', since: 2021, slug: 'aston-martin', car: 'astonmartin', aliases: ['Aston Martin Aramco', 'Aston Martin Aramco F1 Team'] },
	{ id: 'audi', code: 'aud', name: 'Audi', color: '#B00020', since: 2026, slug: 'audi', car: 'audi', aliases: ['Audi F1', 'Audi F1 Team'] },
	{ id: 'cadillac', code: 'cad', name: 'Cadillac', color: '#909090', since: 2026, slug: 'cadillac', car: 'cadillac', aliases: ['Cadillac F1', 'Cadillac F1 Team'] },
	{ id: 'ferrari', code: 'fer', name: 'Ferrari', color: '#E8002D', since: 1950, slug: 'ferrari', car: 'ferrari', aliases: ['Scuderia Ferrari'] },
	{ id: 'haas', code: 'haas', name: 'Haas F1 Team', color: '#B6BABD', since: 2016, slug: 'haas', car: 'haasf1team', aliases: ['Haas'] },
	{ id: 'mclaren', code: 'mcl', name: 'McLaren', color: '#FF8000', since: 1966, slug: 'mclaren', car: 'mclaren', aliases: ['McLaren F1 Team'] },
	{ id: 'mercedes', code: 'mer', name: 'Mercedes', color: '#27F4D2', since: 2010, slug: 'mercedes', car: 'mercedes', aliases: ['Mercedes AMG Petronas', 'Mercedes-AMG Petronas', 'Petronas Mercedes'] },
	{ id: 'rb', code: 'rb', name: 'Racing Bulls', color: '#6692FF', since: 2025, slug: 'racing-bulls', car: 'racingbulls', aliases: ['RB', 'RB F1 Team', 'Racing Bulls F1 Team', 'Visa Cash App RB', 'Visa Cash App RB F1 Team', 'Visa Cash App Racing Bulls', 'Visa Cash App Racing Bulls F1 Team', 'VCARB'] },
	{ id: 'rb', code: 'rb', name: 'RB', color: '#6692FF', since: 2024, until: 2024, car: 'racingbulls', aliases: ['RB F1 Team', 'Visa Cash App RB', 'Racing Bulls'] },
	{ id: 'red_bull', code: 'rbr', name: 'Red Bull Racing', color: '#3671C6', since: 2005, slug: 'redbull-racing', car: 'redbullracing', aliases: ['Red Bull', 'RedBull Racing', 'Oracle Red Bull Racing'] },
	{ id: 'williams', code: 'wil', name: 'Williams', color: '#64C4FF', since: 1977, slug: 'williams', car: 'williams', aliases: ['Williams Racing'] },

	{ id: 'sauber', code: 'sau', name: 'Kick Sauber', color: '#52E252', since: 2024, until: 2025, aliases: ['Sauber', 'Stake F1 Team Kick Sauber'] },
	{ id: 'sauber', code: 'sau', name: 'Sauber', color: '#9B0000', since: 1993, until: 2018, aliases: [] },
	{ id: 'alfa', code: 'alf', name: 'Alfa Romeo', color: '#C92D4B', since: 2019, until: 2023, aliases: ['Alfa Romeo Racing'] },
	{ id: 'alphatauri', code: 'tau', name: 'AlphaTauri', color: '#6692FF', since: 2020, until: 2023, aliases: ['Alpha Tauri', 'Scuderia AlphaTauri'] },
	{ id: 'toro_rosso', code: 'tor', name: 'Toro Rosso', color: '#469BFF', since: 2006, until: 2019, aliases: ['Scuderia Toro Rosso'] },
	{ id: 'racing_point', code: 'rpt', name: 'Racing Point', color: '#F596C8', since: 2019, until: 2020, aliases: [] },
	{ id: 'force_india', code: 'fin', name: 'Force India', color: '#F596C8', since: 2008, until: 2018, aliases: ['Racing Point Force India'] },
	{ id: 'renault', code: 'ren', name: 'Renault', color: '#FFF500', since: 2016, until: 2020, aliases: ['Renault F1 Team'] },
];

const tidy = (name) => String(name || '').trim().toLowerCase().replace(/[\s_]+/g, ' ');

const BY_NAME = new Map();
for (const team of TEAMS) {
	for (const name of new Set([team.id, team.name, ...team.aliases].map(tidy))) {
		BY_NAME.set(name, [...(BY_NAME.get(name) || []), team]);
	}
}

const racedIn = (team, year) => team.since <= year && (team.until ?? Infinity) >= year;

function lookUp(name, year) {
	const found = BY_NAME.get(name);
	return found && (found.find((team) => racedIn(team, Number(year))) || found[0]);
}

/**
 * The team behind a name or id, as it was in that season. Null if we don't know it.
 * Old entries are named after car and engine, so "McLaren-Ford" is McLaren, while
 * "Brabham-Alfa Romeo" is Brabham and not Alfa Romeo.
 */
export function getTeam(name, year = CURRENT_SEASON) {
	const key = tidy(name);
	return lookUp(key, year) || lookUp(key.split('-')[0], year) || null;
}

/** The one spelling we show. A name we don't know, and an old car-engine name, stays as it is. */
export function getTeamName(name, year = CURRENT_SEASON) {
	return lookUp(tidy(name), year)?.name ?? name;
}

export function getTeamColor(name, year = CURRENT_SEASON, fallback = NO_TEAM_COLOR) {
	return getTeam(name, year)?.color ?? fallback;
}

export function getTeamLogoPath(name) {
	const team = getTeam(name);
	return SHOW_PHOTOS && team?.car ? `/images/teams/${team.code}.avif` : null;
}

/** All car pictures are of the 2026 cars. */
export function getCarImage(name) {
	const team = getTeam(name);
	return SHOW_PHOTOS && team?.car ? `/images/cars/2026${team.car}carright.avif` : null;
}

/** The teams of one season, by name. For championship order see teamOrder.js. */
export function getTeams(season = CURRENT_SEASON) {
	return TEAMS.filter((team) => racedIn(team, season)).sort((a, b) =>
		a.name.localeCompare(b.name)
	);
}

export function getTeamBySlug(slug) {
	return (
		getTeams().find(
			(team) => team.slug === slug || tidy(team.name).replace(/ /g, '-') === slug
		) || null
	);
}
