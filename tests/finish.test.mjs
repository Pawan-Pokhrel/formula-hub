import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { finishSeconds, gapAtLine, raceResult } from '../src/lib/track/finish.js';

const race = {
	info: { total_laps: 3, duration_sec: 395.4 },
	lap_starts: [0, 100, 200, 300],
	drivers: {
		AAA: { status: 'Finished', finish_position: 1, laps_completed: 3 },
		BBB: { status: 'Finished', finish_position: 3, laps_completed: 3 },
		CCC: { status: 'Finished', finish_position: 2, laps_completed: 3 },
		LAP: { status: '+1 Lap', finish_position: 4, laps_completed: 2 },
		BAD: { status: 'DSQ', finish_position: 6, laps_completed: 3 },
		OUT: { status: 'DNF', finish_position: 5, laps_completed: 1, retired_at_sec: 150 },
	},
	strategy_driver_laps: {
		AAA: [{ lap: 3, end_sec: 300 }],
		BBB: [{ lap: 3, end_sec: 301.2 }],
		CCC: [{ lap: 3, end_sec: 304 }],
		LAP: [{ lap: 2, end_sec: 395.4 }],
		BAD: [{ lap: 3, end_sec: 306 }],
	},
};
const order = ['AAA', 'BBB', 'CCC', 'BAD', 'LAP'];
const gaps = [0, 1.2, 4, 6, 170];
const board = [
	...order.map((abbr, i) => ({ abbr, position: i + 1, finished: true, gapLeader: gaps[i] })),
	{ abbr: 'OUT', position: 6, finished: false, gapLeader: 50 },
];

test('each car takes the flag when it crosses the line', () => {
	assert.deepEqual(finishSeconds(race), { AAA: 300, BBB: 302, CCC: 304, LAP: 395, BAD: 306 });
	assert.deepEqual(finishSeconds(null), {});
	const old = { ...race, strategy_driver_laps: {} };
	assert.equal(finishSeconds(old).BBB, 300);
});

test('the result is official and says what changed', () => {
	const result = raceResult(race, board);
	assert.deepEqual(result.podium.map((c) => [c.abbr, c.gap]), [['AAA', ''], ['CCC', '+4.000'], ['BBB', '+1.200']]);
	assert.deepEqual(result.dropped.map((c) => [c.abbr, c.atLine, c.official]), [['BBB', 2, 3]]);
	assert.deepEqual(result.disqualified, [{ abbr: 'BAD', atLine: 4 }]);
	assert.equal(gapAtLine(board[4], race.drivers.LAP, 3), '+1 lap');
});

test('a replay without line times shows the result and claims nothing else', () => {
	const result = raceResult({ ...race, strategy_driver_laps: {} }, board);
	assert.deepEqual(result.podium.map((c) => [c.abbr, c.gap]), [['AAA', ''], ['CCC', ''], ['BBB', '']]);
	assert.deepEqual([result.dropped, result.disqualified], [[], []]);
});

const folder = new URL('../../formula-hub-backend/track_data/', import.meta.url);
const files = existsSync(folder) ? readdirSync(folder).filter((f) => /^202[12]_\d+\.json$/.test(f)) : [];

test('every stored race ends with its finishers on the board', { skip: !files.length }, () => {
	for (const file of files) {
		const data = JSON.parse(readFileSync(new URL(file, folder), 'utf8'));
		const home = finishSeconds(data);
		const classified = Object.entries(data.drivers).filter(([, d]) => !['DNF', 'DNS'].includes(d.status));
		assert.deepEqual(Object.keys(home).sort(), classified.map(([a]) => a).sort(), file);
		const end = Math.floor(data.info.duration_sec);
		const finalBoard = Object.keys(home).map((abbr) => ({
			abbr,
			finished: home[abbr] <= end,
			position: data.second_level_timing[abbr].position[end],
			gapLeader: data.second_level_timing[abbr].gap_leader[end],
		}));
		assert.ok(finalBoard.every((e) => e.finished), file);
		assert.equal(new Set(finalBoard.map((e) => e.position)).size, finalBoard.length, file);
		// The first across the line is the first to take the flag, and nobody is ahead of their time.
		const byTime = [...finalBoard].sort((a, b) => a.position - b.position);
		assert.equal(home[byTime[0].abbr], Math.min(...Object.values(home)), file);
		const { podium } = raceResult(data, finalBoard);
		assert.deepEqual(podium.map((c) => c.official), [1, 2, 3], file);
	}
});
