import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import {
	getCarImage,
	getTeam,
	getTeamBySlug,
	getTeamColor,
	getTeamLogoPath,
	getTeamName,
	getTeams,
} from '../src/lib/teams.js';
import {
	getDriverCardImage,
	getDriverName,
	getDrivers,
	withOurDrivers,
	withOurNames,
} from '../src/lib/drivers.js';
import { byTeamOrder, teamOrderFrom } from '../src/lib/teamOrder.js';

const numberOf = (code, season) => getDrivers(season).find((d) => d.code === code)?.number;

test('every spelling of a team gives one name', () => {
	for (const name of ['Red Bull', 'RedBull Racing', 'red_bull', 'Oracle Red Bull Racing']) {
		assert.equal(getTeamName(name), 'Red Bull Racing');
	}
	assert.equal(getTeamName('RB F1 Team', 2026), 'Racing Bulls');
	assert.equal(getTeamName('RB F1 Team', 2024), 'RB');
	assert.equal(getTeamName('Sauber', 2025), 'Kick Sauber');
	assert.equal(getTeamName('Sauber', 2010), 'Sauber');
});

test('an unknown team keeps its name, and is not mistaken for another', () => {
	assert.equal(getTeamName('Brabham-Alfa Romeo'), 'Brabham-Alfa Romeo');
	assert.equal(getTeam('Brabham-Alfa Romeo'), null);
	assert.equal(getTeam('BMW Sauber'), null);
	assert.equal(getTeamLogoPath(undefined), null);
	assert.equal(getTeam('McLaren-Ford').id, 'mclaren');
	assert.equal(getTeamName('McLaren-Ford'), 'McLaren-Ford');
});

test('a team that became another one does not get its pictures', () => {
	for (const name of ['AlphaTauri', 'Sauber', 'Renault', 'Alfa Romeo']) {
		assert.equal(getTeamLogoPath(name), null);
		assert.equal(getCarImage(name), null);
	}
});

test('numbers belong to a season, and nobody runs 1 in 2027', () => {
	assert.equal(numberOf('VER', 2026), 3);
	assert.equal(numberOf('NOR', 2026), 1);
	assert.equal(numberOf('NOR', 2027), 4);
	assert.ok(getDrivers(2027).every((driver) => driver.number !== 1));
});

test('each season has 11 teams with two drivers and different numbers', () => {
	for (const season of [2026, 2027]) {
		const drivers = getDrivers(season);
		assert.equal(getTeams(season).length, 11);
		assert.equal(new Set(drivers.map((d) => d.number)).size, 22);
		for (const team of getTeams(season)) {
			assert.equal(drivers.filter((d) => d.teamId === team.id).length, 2, team.name);
		}
	}
});

test('every picture of the 2026 grid exists', () => {
	for (const { code } of getDrivers(2026)) assert.ok(existsSync(`public${getDriverCardImage(code)}`), code);
	for (const { id, slug } of getTeams(2026)) {
		assert.ok(existsSync(`public${getTeamLogoPath(id)}`), id);
		assert.ok(existsSync(`public${getCarImage(id)}`), id);
		assert.equal(getTeamBySlug(slug).id, id);
	}
	assert.equal(getTeamBySlug('red-bull-racing').id, 'red_bull');
});

test('driver names have one spelling', () => {
	assert.equal(getDriverName('Andrea Kimi Antonelli'), 'Kimi Antonelli');
	assert.equal(getDriverName('Nico Hulkenberg'), 'Nico Hülkenberg');
	assert.equal(getDriverName('Jos Verstappen'), 'Jos Verstappen');
});

test('API answers are renamed at any depth, and other values are untouched', () => {
	const answer = {
		event: { year: 2026 },
		bands: { top3: { rows: [{ driver_name: 'Sergio Perez', team_name: 'Cadillac F1 Team', team_color: '#fff' }] } },
		trace: [1, 2],
		missing: null,
	};
	const row = withOurNames(answer).bands.top3.rows[0];
	assert.deepEqual(row, { driver_name: 'Sergio Pérez', team_name: 'Cadillac', team_color: '#909090' });
	assert.deepEqual(withOurNames(answer).trace, [1, 2]);
	assert.equal(withOurNames(answer).missing, null);
	const { drivers } = withOurDrivers({ drivers: { X: { full_name: 'X', team: 'Nobody', color: '#123456' } } }, 2021);
	assert.deepEqual(drivers.X, { full_name: 'X', team: 'Nobody', color: '#123456' });
	assert.equal(getTeamColor('Nobody'), '#6B7280');
});

test('menus follow the real standings, and teams without a place come last', () => {
	const order = teamOrderFrom([
		{ position: 2, team_name: 'Red Bull' },
		{ position: 1, team_name: 'Mercedes' },
	]);
	assert.deepEqual(order, ['mercedes', 'red_bull']);
	assert.deepEqual(['audi', 'red_bull', 'mercedes'].sort(byTeamOrder(order)), ['mercedes', 'red_bull', 'audi']);
	assert.deepEqual(['b', 'a'].sort(byTeamOrder([])), ['b', 'a']);
});
