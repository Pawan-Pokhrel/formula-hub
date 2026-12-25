import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runs, spread, ticks } from '../src/components/ui/chart/scale.js';
import { CURRENT_DRIVERS } from '../src/lib/drivers.js';
import { origin } from '../src/lib/nationality.js';
import { forTeam, headToHead, points, resultKind, resultText, searchDrivers, shortRace, tableAfter, withGaps, yearSpans } from '../src/lib/season.js';

const found = (query) => searchDrivers(CURRENT_DRIVERS, query).map((driver) => driver.code).sort();

test('search ignores accents and knows numbers, codes, teams and countries', () => {
	assert.deepEqual(found('hulkenberg'), ['HUL']);
	assert.deepEqual(found('Hülkenberg'), ['HUL']);
	assert.deepEqual(found('44'), ['HAM']);
	assert.deepEqual(found('4'), []);
	assert.deepEqual(found('ferrari'), ['HAM', 'LEC']);
	assert.deepEqual(found('lewis ferrari'), ['HAM']);
	assert.ok(found('britain').includes('NOR') && !found('britain').includes('VER'));
	assert.equal(found('').length, CURRENT_DRIVERS.length);
	assert.deepEqual(found('zzz'), []);
});

test('we know the country of every driver', () => {
	for (const driver of CURRENT_DRIVERS) assert.ok(origin(driver.nationality).flag, driver.fullName);
});

const round = (number, finish, total, place, more) => ({ round: number, grid: 5, finish, finish_text: finish ? String(finish) : 'R', points: 0, total, place, ...more });
const rows = [
	{ name: 'A', position: 1, points: 43, rounds: [round(1, 2, 18, 2), round(2, 1, 43, 1)] },
	{ name: 'B', position: 2, points: 25, rounds: [round(1, 1, 25, 1), round(2, null, 25, 2)] },
];

test('the table after a round shows that moment, and without one the final table', () => {
	const first = tableAfter(rows, 1);
	assert.deepEqual(first.map((row) => [row.name, row.total, row.gap, row.winsSoFar]), [['B', 25, 0, 1], ['A', 18, 7, 0]]);
	assert.deepEqual(tableAfter(rows).map((row) => [row.name, row.total, row.ahead]), [['A', 43, 0], ['B', 25, 18]]);
});

test('without points by round the published table is shown, whatever the round', () => {
	const old = rows.map((row) => ({ ...row, rounds: row.rounds.map((item) => ({ ...item, total: null, place: null })) }));
	assert.deepEqual(tableAfter(old, 1).map((row) => row.total), [43, 25]);
});

test('teammates are compared only in races both entered', () => {
	const a = [round(1, 3), round(2, null), round(3, 4), round(4, null)];
	const b = [round(1, 5, 0, 0, { grid: 2 }), round(2, 9), round(4, null)];
	assert.deepEqual(headToHead(a, b), { races: [1, 1], grid: [0, 1], both: 3 });
});

test('a driver with two teams is counted for each apart', () => {
	const driver = { rounds: [round(1, 1, 0, 0, { team_id: 'x' }), round(2, 3, 0, 0, { team_id: 'y' }), round(3, null, 0, 0, { team_id: 'y' })] };
	assert.deepEqual(forTeam(driver, 'y'), { races: 2, wins: 0, podiums: 1, best: 3 });
	assert.deepEqual(forTeam(undefined, 'y'), { races: 0, wins: 0, podiums: 0, best: null });
});

test('results, points and years are written the way people read them', () => {
	assert.equal(resultText('R'), 'Ret');
	assert.equal(resultText('12'), '12');
	assert.equal(resultKind(round(1, 1)), 'win');
	assert.equal(resultKind(round(1, null)), 'out');
	assert.equal(points(null), '–');
	assert.equal(points(0), '0');
	assert.equal(points(12.5), '12.5');
	assert.equal(shortRace('Bahrain Grand Prix in Malaysia'), 'Bahrain in Malaysia');
	assert.equal(yearSpans([2021, 2022, 2024]), '2021–2022, 2024');
});

test('a year away breaks a career line', () => {
	const seasons = [{ year: 1954, place: null }, { year: 2010, place: 4 }, { year: 2013, place: 2 }];
	assert.deepEqual(withGaps(seasons).map((season) => [season.year, season.place]), [[2010, 4], [2011, null], [2012, null], [2013, 2]]);
	assert.deepEqual(withGaps([]), []);
});

test('charts have round steps, broken lines and labels that keep apart', () => {
	assert.deepEqual(ticks(0, 100, 5), [0, 20, 40, 60, 80, 100]);
	assert.equal(runs([{ x: 1, y: 1 }, { x: 2, y: null }, { x: 3, y: 3 }, { x: 4, y: 0 }]).length, 2);
	const placed = spread([50, 51, 52], 10, 0, 100);
	assert.ok(placed[1] - placed[0] >= 10 && placed[2] - placed[1] >= 10);
});
