import assert from 'node:assert/strict';
import { test } from 'node:test';
import { careerStory, comparisonHref, count, duels, findRow, pickPair, placeText, raceGap, raceStory, readComparison, seasonStory, teamRounds, together } from '../src/lib/compare/compare.js';
import { forTeam, headToHead } from '../src/lib/season.js';

const DRIVERS = [
	{ id: 'max_verstappen', code: 'VER', name: 'Max Verstappen', points: 100 },
	{ id: 'norris', code: 'NOR', name: 'Lando Norris', points: 80 },
	{ id: 'hamilton', code: 'HAM', name: 'Lewis Hamilton', points: 60 },
	{ id: 'senna', code: null, name: 'Ayrton Senna', points: 50 },
];
const TEAMS = [
	{ id: 'mclaren', name: 'McLaren', team_name: 'McLaren' },
	{ id: 'red_bull', name: 'Red Bull Racing', team_name: 'Red Bull' },
];
const pair = (a, b, more) => pickPair(DRIVERS, DRIVERS, { a, b, year: 2026, yearB: 2026, ...more }).map((row) => row?.code ?? row?.id);

test('an address says the same thing after a round trip', () => {
	for (const text of ['year=2021&a=HAM&b=VER', 'year=2021&round=22&a=HAM&b=VER', 'type=teams&year=2026&a=ferrari&b=red_bull', 'view=career&year=2026&yearb=1988&a=HAM&b=senna']) {
		const read = readComparison(Object.fromEntries(new URLSearchParams(text)), 2026);
		assert.equal(comparisonHref(read), `/compare?${text}`);
	}
});

test('links from before the new page still work', () => {
	const read = readComparison({ type: 'constructors', view: 'season', round: 'all', year: '2025', a: 'Red Bull Racing', b: 'McLaren' }, 2026);
	assert.deepEqual([read.isTeam, read.career, read.round, read.year], [true, false, null, 2025]);
	assert.equal(findRow(TEAMS, read.a, 2025).id, 'red_bull');
});

test('nonsense in the address falls back to the defaults', () => {
	const read = readComparison({ year: '1890', round: 'x', view: ['career', 'season'], yearb: '3000', a: ['HAM', 'VER'] }, 2026);
	assert.deepEqual([read.year, read.yearB, read.round, read.career, read.a], [2026, 2026, null, true, 'HAM']);
});

test('the leader can be on either side, and a name or id is as good as a code', () => {
	assert.deepEqual(pair('HAM', 'VER'), ['HAM', 'VER']);
	assert.deepEqual(pair('ver', 'Lewis Hamilton'), ['VER', 'HAM']);
	assert.deepEqual(pair('senna', 'NOR'), ['senna', 'NOR']);
});

test('someone missing from the season is replaced, and the other side stays', () => {
	assert.deepEqual(pair('MSC', 'VER'), ['NOR', 'VER']);
	assert.deepEqual(pair('HAM', 'MSC'), ['HAM', 'VER']);
	assert.deepEqual(pair('', ''), ['VER', 'NOR']);
	assert.deepEqual(pair('NOR', 'NOR'), ['NOR', 'VER']);
	assert.deepEqual(pickPair([], [], { a: 'VER', b: 'NOR' }), [null, null]);
});

const race = (round, finish, grid, points = 0) => ({ round, finish, finish_text: finish ? String(finish) : 'R', grid, points });
const A = [race(1, 1, 2, 25), race(2, null, 1), race(3, 4, 0, 12), race(4, null, 5)];
const B = [race(1, 2, 1, 18), race(2, 9, 3, 2), race(4, null, 6), race(5, 1, 1, 25)];

test('duels count only races both were in, and nobody wins when both retire', () => {
	const list = duels(A, B);
	assert.deepEqual(list.map((duel) => [duel.round, duel.race, duel.grid]), [[1, 0, 1], [2, 1, 0], [4, null, 0]]);
	assert.deepEqual(count(list, 'race'), headToHead(A, B).races);
	assert.deepEqual(count(list, 'grid'), headToHead(A, B).grid);
	assert.deepEqual(count(list, 'points'), [1, 1]);
});

test('a team is as good as its better car', () => {
	const drivers = [
		{ name: 'One', code: 'ONE', rounds: [{ ...race(1, null, 3), team_id: 'mclaren' }] },
		{ name: 'Two', code: 'TWO', rounds: [{ ...race(1, 5, 8), team_id: 'mclaren' }] },
		{ name: 'Three', code: 'THR', rounds: [{ ...race(1, 1, 1), team_id: 'ferrari' }] },
	];
	const [round] = teamRounds({ id: 'mclaren', rounds: [{ round: 1, points: 10, total: 10, place: 2 }] }, drivers);
	assert.deepEqual([round.finish, round.grid, round.cars.map((car) => car.code)], [5, 3, ['TWO', 'ONE']]);
});

test('gaps come from the official times', () => {
	const win = { position: 1, time: '1:27:36.635', laps: 58 };
	const second = { position: 2, time: '+1.672', laps: 58 };
	const tenth = { position: 10, time: '+1:12.500', laps: 58 };
	// Some sources give a lapped car a time as well.
	const lapped = { position: 15, time: '+0.400', laps: 57 };
	assert.equal(raceGap(second, win), '1.672 s');
	assert.equal(raceGap(second, tenth), '1 min 10.828 s');
	assert.equal(raceGap(tenth, lapped), '1 lap');
	assert.equal(raceGap(lapped, { ...lapped, position: 17, time: null }), '2 places');
});

test('a car without a place says why', () => {
	assert.equal(placeText({ finish: 4, finish_text: '4' }), 'P4');
	assert.equal(placeText({ finish: null, finish_text: 'W' }), 'DNS');
	assert.equal(placeText(undefined), '–');
});

test('the sentences are true whoever is ahead', () => {
	const names = ['Hamilton', 'Verstappen'];
	const list = duels([race(1, 1, 1, 25), race(2, 3, 2, 15)], [race(1, 2, 2, 18), race(2, 4, 1, 12)]);
	const over = { over: true, year: 2021 };
	assert.equal(seasonStory([{ points: 40 }, { points: 30 }], names, list, over), 'Hamilton ended 2021 10 points ahead of Verstappen, and finished ahead in 2 of the 2 races they were both in.');
	assert.equal(seasonStory([{ points: 30 }, { points: 31 }], names, list, { over: false }), 'Verstappen is 1 point ahead of Hamilton, but Hamilton finished ahead in 2 of the 2 races they were both in.');
	assert.equal(seasonStory([{ points: 5 }, { points: 5 }], names, [], over), 'They ended 2021 level on points. They were never in the same race that season.');
	assert.match(seasonStory([{ points: null }, { points: null }], names, list, over), /^There was no championship for them in 2021\. Hamilton finished ahead in 2 of/);
	assert.equal(raceStory(names, list[1]), 'Hamilton finished third, 1 place ahead of Verstappen.');
	assert.equal(raceStory(names, duels([race(1, null, 1)], [race(1, 12, 2)])[0]), 'Verstappen finished 12th. Hamilton was not classified.');
	assert.equal(raceStory(names, duels([race(1, null, 1)], [race(1, 21, 2)])[0]), 'Verstappen finished 21st. Hamilton was not classified.');
	assert.equal(raceStory(names, undefined, [race(1, 2, 1), undefined]), 'Verstappen was not in this race.');
	const career = (world_championships, career_wins, career_entries) => ({ world_championships, career_wins, career_entries });
	assert.equal(careerStory([career(7, 106, 403), career(4, 76, 256)], names), 'Hamilton has 7 titles and Verstappen 4. Hamilton has won 106 of 403 races (26.3%), Verstappen has won 76 of 256 races (29.7%).');
	assert.equal(careerStory([career(0, 0, 20), career(1, 3, 30)], names), 'Verstappen has 1 title and Hamilton none. Hamilton has won none of 20 races, Verstappen has won 3 of 30 races (10.0%).');
});

test('nobody loses a race they did not start', () => {
	const item = (round, finish, finish_text = String(finish)) => ({ round, finish, finish_text, grid: finish, points: 0 });
	const mine = [item(1, 5), item(2, null, 'W'), item(3, 4)];
	const theirs = [item(1, 6), item(2, 7), item(3, null, 'W')];
	const list = duels(mine, theirs);
	assert.equal(list.length, 3); // the strip still shows who did not start
	assert.equal(together(list).length, 1);
	assert.deepEqual(count(list, 'race'), [1, 0]);
	assert.deepEqual(headToHead(mine, theirs), { races: [1, 0], grid: [1, 0], both: 1 });
	assert.equal(raceStory(['Norris', 'Piastri'], list[1], [mine[1], theirs[1]]), 'Norris did not start. Piastri finished 7th.');
	assert.equal(forTeam({ rounds: mine.map((one) => ({ ...one, team_id: 'mclaren' })) }, 'mclaren').races, 2);
});
