/**
 * The engineer's answer in words, and the two other models beside it. Numbers come from the
 * server; nothing here knows about React.
 */
import { ordinal } from './names.js';

export const TYRE_WORDS = { SOFT: 'softs', MEDIUM: 'mediums', HARD: 'hards', INTERMEDIATE: 'intermediates', WET: 'wets' };
const NEUTRAL_WORDS = { SC: 'safety car', VSC: 'virtual safety car' };
/** Plans this much worse than the best one still count as part of the pit window. */
const AS_GOOD = 0.05;
const CLOSE = 0.08;

export const percent = (share) => {
	const value = share * 100;
	if (value > 0 && value < 1) return 'under 1%';
	if (value < 100 && value > 99) return 'over 99%';
	return `${Math.round(value)}%`;
};

/** "Box lap 45 for softs", "Box this lap for softs", "Stay out to the flag". */
export function planWords(plan, lap) {
	if (!plan.pit_lap) return 'Stay out to the flag';
	return `Box ${plan.pit_lap === lap + 1 ? 'this lap' : `lap ${plan.pit_lap}`} for ${TYRE_WORDS[plan.compound]}`;
}

const likeliest = (spread) => Object.entries(spread).reduce((best, one) => (one[1] > best[1] ? one : best));

/** How good a plan is: the chance against the rival, or the place it most often ends in. */
export function oddsWords(answer, plan, name) {
	if (answer.target) {
		const ahead = answer.model.gap_to_target_s < 0;
		return { share: plan.p_finish_ahead_of_target, text: `to ${ahead ? 'stay' : 'finish'} ahead of ${name(answer.target)}` };
	}
	const [place, share] = likeliest(plan.position_distribution);
	return { share, text: `to finish ${ordinal(Number(place))}` };
}

/** The call: a title of a few words, its odds, and the reasons as sentences. */
export function callWords(answer, name) {
	if (!answer.can_call) return { title: 'I can’t call this', odds: null, reasons: [answer.message] };
	const { best, model, decision_lap: lap, neutral } = answer;
	if (!best) return { title: 'No legal plan is left', odds: null, reasons: ['Every plan breaks the rule of two kinds of tyre, or asks more laps of a set than it lasts.'] };
	const reasons = [];
	const { compound, age } = model.driver_tyres;
	const wear = (tyre, laps) => model.compound_offset_s[tyre] + model.deg_s_per_lap[tyre] * laps;
	if (best.pit_lap) {
		const gain = wear(compound, age + best.pit_lap - lap + 2) - wear(best.compound, 2);
		reasons.push(
			neutral ?
				`A stop costs about ${Math.round(model.pit_loss_now_s)} seconds instead of ${Math.round(model.pit_loss_s)}, because the ${NEUTRAL_WORDS[neutral]} is out.`
			:	`A stop costs about ${Math.round(model.pit_loss_s)} seconds here.`
		);
		reasons.push(
			gain > 0.05 ?
				`New ${TYRE_WORDS[best.compound]} are about ${gain.toFixed(1)} seconds a lap faster than staying on these ${TYRE_WORDS[compound]}.`
			:	`New ${TYRE_WORDS[best.compound]} are no faster than these ${TYRE_WORDS[compound]}, but the rules ask for a second kind of tyre.`
		);
	} else {
		reasons.push(`These ${TYRE_WORDS[compound]} are ${age} ${age === 1 ? 'lap' : 'laps'} old with ${answer.total_laps - lap} to go, and a stop costs about ${Math.round(model.pit_loss_now_s ?? model.pit_loss_s)} seconds.`);
	}
	if (best.median_catch_lap && best.p_catch >= 0.2) reasons.push(`${name(answer.driver)} is within a second of ${name(answer.target)} by about lap ${best.median_catch_lap}, in ${percent(best.p_catch)} of the runs.`);
	const other = answer.plans.find((plan) => (best.pit_lap ? !plan.pit_lap : plan.pit_lap));
	const odds = oddsWords(answer, best, name);
	if (other && answer.target) {
		const gap = best.p_finish_ahead_of_target - other.p_finish_ahead_of_target;
		if (gap < CLOSE) reasons.push(`It is close: ${best.pit_lap ? 'staying out' : planWords(other, lap).toLowerCase()} gives ${percent(other.p_finish_ahead_of_target)}.`);
	}
	if (answer.rivals_do_the_opposite?.length) reasons.push(`It expects ${listWords(answer.rivals_do_the_opposite.slice(0, 2).map(name))} to do the opposite.`);
	return { title: planWords(best, lap), odds, reasons };
}

export const listWords = (words) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** First and last lap to stop on this tyre that are about as good as the best plan. */
export function pitWindow(answer) {
	const { best, plans } = answer;
	if (!best?.pit_lap) return null;
	const worth = (plan) => (answer.target ? plan.p_finish_ahead_of_target : -plan.expected_position / 4);
	const laps = plans.filter((plan) => plan.pit_lap && plan.compound === best.compound && worth(best) - worth(plan) <= AS_GOOD).map((plan) => plan.pit_lap);
	return { from: Math.min(...laps), to: Math.max(...laps), compound: best.compound };
}

/** Seconds ahead of the rival at the end of each finished lap; behind is below zero. */
export function gapSoFar(race, car, rival, second, from = 1) {
	const other = race.lapsOf(rival);
	return race
		.lapsOf(car)
		.filter((lap) => lap.lap >= from && lap.end !== null && other[lap.lap - 1]?.end && Math.max(lap.end, other[lap.lap - 1].end) <= second)
		.map((lap) => ({ x: lap.lap, y: other[lap.lap - 1].end - lap.end }));
}

/** Where this car would rejoin if it stopped now: the place, and the car just ahead. */
export function rejoinAt(board, car, loss) {
	const me = board?.find((row) => row.id === car);
	if (!me || me.gapLeader === null || !me.active) return null;
	const after = (me.position === 1 ? 0 : me.gapLeader) + loss;
	const ahead = board.filter((row) => row.active && row.id !== car && (row.position === 1 ? 0 : (row.gapLeader ?? Infinity)) < after);
	const next = ahead.at(-1);
	return { place: ahead.length + 1, behind: next?.id ?? null, gap: next ? after - (next.position === 1 ? 0 : next.gapLeader) : null };
}

const asOpinion = (stop, tyre, sure) => ({ stop, tyre: stop ? tyre : null, sure });

/** The three calls in one shape: { stop: lap or null, tyre, sure }. */
export function opinions({ answer, rules, model, lap, totalLaps }) {
	const out = [];
	if (answer?.best) {
		const { best } = answer;
		out.push({ id: 'engineer', name: 'The engineer', how: 'Simulates every plan to the flag', ...asOpinion(best.pit_lap, best.compound, answer.target ? best.p_finish_ahead_of_target : null) });
	}
	const rule = rules?.recommendations?.[0];
	if (rule) out.push({ id: 'rules', name: 'Rules of thumb', how: 'Adds up tyre wear and one stop', ...asOpinion(rule.stops_remaining === 0 ? null : Math.max(lap + 1, rule.pit_lap), rule.compound) });
	if (model) {
		const next = lap + Math.max(1, Math.round(model.laps_to_pit));
		out.push({ id: 'model', name: 'Trained model', how: 'Learned from what teams did', ...asOpinion(next >= totalLaps - 1 ? null : next, model.recommended_compound, model.confidence) });
	}
	return out;
}

/** One sentence on where the opinions differ. */
export function compareWords(list) {
	if (list.length < 2) return null;
	const all = list.length === 2 ? 'Both' : 'All three';
	const stops = list.filter((one) => one.stop);
	if (!stops.length) return `${all} say: stay out.`;
	if (stops.length < list.length) return `They disagree: ${listWords(stops.map((one) => one.name.toLowerCase()))} would stop again, ${listWords(list.filter((one) => !one.stop).map((one) => one.name.toLowerCase()))} would not.`;
	const laps = stops.map((one) => one.stop);
	const [first, last] = [Math.min(...laps), Math.max(...laps)];
	const tyres = new Set(stops.map((one) => one.tyre));
	const when = last - first <= 2;
	if (when && tyres.size === 1) return `${all} agree: ${TYRE_WORDS[stops[0].tyre]}, around lap ${first}.`;
	if (when) return `They agree on when, around lap ${first}, but not on the tyre.`;
	if (tyres.size === 1) return `They agree on ${TYRE_WORDS[stops[0].tyre]}, but not on when: from lap ${first} to lap ${last}.`;
	return `They disagree on when, from lap ${first} to lap ${last}, and on the tyre.`;
}
