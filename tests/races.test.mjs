import assert from 'node:assert/strict';
import test from 'node:test';
import { getCircuitOutline } from '../src/lib/circuits.js';
import { BLOCKS, cleanLayout, favouriteSpans, moveBlock, placeBlocks } from '../src/lib/home/layout.js';
import { CLIPS, FAMOUS } from '../src/lib/races/famous.js';
import { resultTime, searchRaces, showRaces, withMine } from '../src/lib/races/find.js';
import { NO_TEAM_COLOR, getTeamColor } from '../src/lib/teams.js';

const race = (round, race_name, circuit_name, location, country, more) => ({ round, race_name, circuit: { circuit_name, location, country }, state: 'ready', saved: false, ...more });
const RACES = [
	race(1, 'British Grand Prix', 'Silverstone Circuit', 'Silverstone', 'United Kingdom'),
	race(2, 'São Paulo Grand Prix', 'Autódromo José Carlos Pace', 'São Paulo', 'Brazil', { state: 'possible' }),
	race(3, 'Italian Grand Prix', 'Autodromo Nazionale di Monza', 'Monza', 'Italy', { state: 'estimated' }),
	{ round: 4, race_name: 'Swiss Grand Prix', circuit: null, state: 'none', saved: true },
];
const rounds = (list) => list.map(({ round }) => round);

test('a race is found by what people call its country, circuit or town', () => {
	assert.deepEqual(rounds(searchRaces(RACES, 'britain')), [1]);
	assert.deepEqual(rounds(searchRaces(RACES, 'UK')), [1]);
	assert.deepEqual(rounds(searchRaces(RACES, 'sao paulo')), [2]);
	assert.deepEqual(rounds(searchRaces(RACES, 'monza italy')), [3]);
	assert.deepEqual(rounds(searchRaces(RACES, 'swiss')), [4]);
	assert.deepEqual(rounds(searchRaces(RACES, 'atlantis')), []);
	assert.equal(searchRaces(RACES, '  '), RACES);
});

test('ready means there is a replay, measured or estimated', () => {
	assert.deepEqual(rounds(showRaces(RACES, 'ready')), [1, 3]);
	assert.deepEqual(rounds(showRaces(RACES, 'saved')), [4]);
	assert.deepEqual(rounds(showRaces(withMine(RACES, [{ round: 2, state: 'ready', saved: true }]), 'saved')), [2, 4]);
});

test('a gap can’t be read as a lap time', () => {
	assert.equal(resultTime({ position: 1, time: '1:33:07.680' }), '1:33:07.680');
	assert.equal(resultTime({ position: 2, time: '+15.841' }), '+15.841 s');
	assert.equal(resultTime({ position: 3, time: '1:02.475' }), '+1:02.475');
	assert.equal(resultTime({ position: 3, time: '+1 lap' }), '+1 lap');
	assert.equal(resultTime({ position: 3, time: null }), '–');
});

test('every famous race has a drawing, a team colour of its year and one full sentence', () => {
	assert.equal(new Set(FAMOUS.map(({ year, round }) => `${year}/${round}`)).size, 12);
	for (const one of FAMOUS) {
		assert.ok(getCircuitOutline(one.circuit), one.name);
		assert.notEqual(getTeamColor(one.team, one.year), NO_TEAM_COLOR);
		assert.match(one.line, /^[A-ZÀ-Þ].{20,95}\.$/);
	}
	for (const clip of Object.values(CLIPS)) assert.ok(clip.from < clip.to && getCircuitOutline(clip.circuit));
});

test('a kept layout survives new, unknown and doubled blocks', () => {
	const all = BLOCKS.map(({ id }) => id);
	assert.deepEqual(cleanLayout(null), { order: all, hidden: [] });
	const { order, hidden } = cleanLayout({ order: ['news', 'next-race', 'news', 'season'], hidden: ['f1-news', 'points'] });
	assert.deepEqual([...order].sort(), [...all].sort());
	assert.ok(order.indexOf('news') < order.indexOf('season'));
	assert.deepEqual(hidden, ['points']);
	assert.deepEqual(moveBlock(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']);
	assert.deepEqual(moveBlock(['a', 'b'], 'a', -1), ['a', 'b']);
});

test('no order of blocks leaves a hole in a row', () => {
	const all = BLOCKS.map(({ id }) => id);
	const orders = [all, [...all].reverse(), ['points', 'season', 'news', 'last-race', 'favourites', 'continue']];
	for (const order of orders) {
		for (const hidden of [[], ['points'], ['news', 'season'], all]) {
			let row = 0;
			for (const { span } of placeBlocks({ order, hidden })) {
				row += span;
				assert.ok(row <= 6);
				if (row === 6) row = 0;
			}
			assert.equal(row, 0);
		}
	}
});

test('any number of favourites ends with a full row', () => {
	for (let drivers = 0; drivers <= 4; drivers++) {
		for (let teams = 0; teams <= 2; teams++) {
			if (!drivers && !teams) continue;
			const { columns, driver, team, more } = favouriteSpans(drivers, teams);
			let at = 0;
			for (const span of [...Array(drivers).fill(driver), ...Array(teams).fill(team), more].filter(Boolean)) {
				assert.ok(at + span <= columns, `${drivers} drivers, ${teams} teams`);
				at = (at + span) % columns;
			}
			assert.equal(at, 0, `${drivers} drivers, ${teams} teams`);
		}
	}
});
