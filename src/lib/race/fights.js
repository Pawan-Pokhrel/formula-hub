/**
 * Battles, tyres in the last seconds and the overtaking aid at one moment. Worked out from the
 * race alone, so jumping back and forth always gives the same answer.
 */
import { TREND_DEADBAND, TREND_WINDOW_SEC, attackAid, detectBattleTrains, isNeutralised } from './battles.js';

const REMEMBER_SEC = 6;
/**
 * On the first two laps everybody is within a second of somebody, which is a pack and not a
 * battle. The sport kept DRS off for the same two laps. After a restart there is no such wait:
 * the fight for the title in Abu Dhabi 2021 was the one lap after a safety car.
 */
export const FIRST_BATTLE_LAP = 3;
export const isPack = (race, second) => race.lapAt(second) < Math.min(FIRST_BATTLE_LAP, race.totalLaps);

function trainsAt(race, second, previousLinks) {
	return detectBattleTrains(race.board(second), {
		lap: race.lapAt(second),
		previousLinks,
		pitLaneLaps: race.pitLaps,
		neutralised: second < 5 || isNeutralised(race.flagsAt(second)),
	});
}

/** Groups of cars within a second of each other, the fight for the highest place first. */
export function battlesAt(race, second) {
	if (!race.board(second) || isPack(race, second)) return [];
	// A gap that opens a little for a moment doesn't end a battle.
	const before = race.board(second - REMEMBER_SEC) ? trainsAt(race, second - REMEMBER_SEC).links : undefined;
	return trainsAt(race, second, before).trains;
}

/** The battle to show: the one picked, else the one with the chosen car, else the first. */
export function pickBattle(trains, picked, car) {
	const shared = (train) => train.drivers.filter((driver) => picked?.includes(driver)).length;
	const best = [...trains].sort((a, b) => shared(b) - shared(a))[0];
	if (best && shared(best) >= 2) return best;
	return trains.find((train) => train.drivers.includes(car)) ?? trains[0] ?? null;
}

const gapBetween = (board, ahead, behind) => {
	const [a, b] = [ahead, behind].map((car) => board?.find((row) => row.id === car)?.gapLeader);
	return a === null || a === undefined || b === null || b === undefined ? null : b - a;
};

/** Is the gap closing? Compared with about a lap ago: 'closing', 'opening', 'holding' or null. */
export function trendOf(race, ahead, behind, second) {
	const now = gapBetween(race.board(second), ahead, behind);
	const before = second > TREND_WINDOW_SEC ? gapBetween(race.board(second - TREND_WINDOW_SEC), ahead, behind) : null;
	if (now === null || before === null || before < 0) return null;
	return now - before <= -TREND_DEADBAND ? 'closing' : now - before >= TREND_DEADBAND ? 'opening' : 'holding';
}

export const aidAt = (race, second, interval) =>
	attackAid({
		season: race.year,
		drsPeriods: race.drs,
		timeSec: second,
		lap: race.lapAt(second),
		interval,
		neutralised: isNeutralised(race.flagsAt(second)),
	});

/** Before this lap the odds model has no pace to compare (FIRST_LAP on the server). */
const FIRST_ODDS_LAP = 2;

/** Why there are no odds right now, or null when there can be. */
export function whyNoOdds(lap, totalLaps, horizon) {
	if (lap < FIRST_ODDS_LAP) return `Odds start once lap ${FIRST_ODDS_LAP} is complete.`;
	// The lap before still counts for cars that are finishing it.
	if (lap - 1 + horizon > totalLaps) return `Fewer than ${horizon} laps left, so there is nothing more to predict.`;
	return null;
}
