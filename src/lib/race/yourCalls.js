/** Words and judgements for "You make the call". The numbers come from ml/your_calls.py. */
export const WALLS = {
	'spain-2021': {
		name: 'Spanish Grand Prix 2021',
		short: 'Spain 2021',
		wall: 'Mercedes',
		title: 'Lap 41. Stay out, or box?',
		scene: 'Hamilton has sat about a second behind Verstappen for nine laps and can’t get past, on tyres four laps younger. There is another set of mediums in the garage, but a stop costs about 24 seconds.',
		clip: { from: 3462, to: 3531, speed: 3, circuit: 'catalunya', cars: ['HAM', 'VER'] },
		options: { stay: ['Stay out', 'Hold second and hope for a mistake'], box: ['Box next lap', 'Newer mediums, then 24 laps to catch him'], wait: ['Wait until lap 50', 'Younger tyres for a shorter chase'] },
		after: 'Mercedes stopped him on lap 42. He came back 22 seconds behind, took more than a second a lap out of Verstappen and passed him on lap 60. Red Bull then stopped too, and Hamilton won by 16 seconds.',
		lesson: 'Stopping mattered far more than when. Staying behind was the one answer the engineer liked least.',
		watch: 3575,
	},
	'abu-dhabi-2021': {
		name: 'Abu Dhabi Grand Prix 2021',
		short: 'Abu Dhabi 2021',
		wall: 'Mercedes',
		title: 'Lap 53. The safety car is out.',
		scene: 'Hamilton leads the race that decides the title, on tyres that are 40 laps old. A stop is cheap now, about 18 seconds. But whatever you do, Verstappen behind you can do the opposite.',
		clip: { from: 4676, to: 4738, speed: 3, circuit: 'yas_marina', cars: ['HAM', 'VER'] },
		options: { stay: ['Stay out', 'Keep the lead, on old hards'], box: ['Box now', 'Newer softs, and probably second place'], wait: ['Box a lap later', 'See what Red Bull does first'] },
		after: 'Mercedes left him out. Verstappen stopped for softs behind him, the race went green for one last lap, and he passed Hamilton to win the race and the title.',
		lesson: 'A good call can still lose. The engineer also can’t know how long race control keeps the safety car out, and it doesn’t count the lapped cars that were let through.',
		watch: 4750,
	},
};
export const WALL_IDS = Object.keys(WALLS);

const NEAR = 0.02;
const chance = (one) => one.p_finish_ahead_of_target;

export const isSamePlan = (a, b) => a.pit_lap === b.pit_lap && a.compound === b.compound;

/**
 * The answers side by side, best first, each with who chose it. The engineer's own plan is a row
 * of its own when it was none of the choices.
 */
export function answersOf(call, mine) {
	const rows = call.options.map((option) => ({ ...option, you: option.id === mine, team: option.id === call.team, engineer: isSamePlan(option, call.engineer) }));
	if (!rows.some((row) => row.engineer)) rows.push({ ...call.engineer, id: 'engineer', you: false, team: false, engineer: true });
	return rows.sort((a, b) => chance(b) - chance(a));
}

/** One sentence about your choice: with or against the engineer, and with or against the team. */
export function judge(call, mine, wall) {
	const option = call.options.find((one) => one.id === mine);
	const best = Math.max(chance(call.engineer), ...call.options.map(chance));
	const good = chance(option) >= best - NEAR * 2;
	const same = option.id === call.team;
	if (good) return same ? `You, the engineer and ${wall} agree.` : `The engineer is with you. ${wall} was not.`;
	return same ? `You did what ${wall} did. The engineer would not.` : `Neither the engineer nor ${wall} would do that.`;
}

/** The real gap and the gap your plan would give, above zero when ahead. */
export function gapLines(call, plan) {
	const ahead = (value) => (value === 0 ? 0 : -value);
	const real = call.real.gap.map(([x, gap]) => ({ x, y: ahead(gap) }));
	const now = real.find((point) => point.x === call.lap);
	const at = (values) => values.map((value, i) => ({ x: call.lap + 1 + i, y: ahead(value) }));
	const [low, mid, high] = [at(plan.gap.high), at(plan.gap.mid), at(plan.gap.low)];
	return {
		real,
		plan: [now, ...mid],
		range: [{ x: now.x, low: now.y, high: now.y }, ...mid.map(({ x }, i) => ({ x, low: low[i].y, high: high[i].y }))],
	};
}
