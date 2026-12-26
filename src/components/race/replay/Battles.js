'use client';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { getOvertakeProbabilities } from '@/lib/api/trackApi';
import { FIRST_BATTLE_LAP, trendOf, whyNoOdds } from '@/lib/race/fights';
import { isNeutralised } from '@/lib/race/battles';
import { gapText, ordinal } from '@/lib/race/names';
import { useState } from 'react';
import { useRace } from '../RaceProvider';

const TREND_WORDS = { closing: 'and closing', opening: 'and opening', holding: 'and steady' };

function Odds({ odds, horizon }) {
	if (!odds) return <span className="text-[13px] text-text-2">No odds yet</span>;
	return (
		<span className="text-right">
			<span className="block text-xl leading-none font-extrabold tabular-nums">{Math.round(odds.chance)}%</span>
			<span className="text-xs text-text-2">in {horizon} laps</span>
		</span>
	);
}

/** Every fight on track now, the odds of a pass, and any two cars you want to try. */
export default function Battles({ second, trains, settling }) {
	const { race, setPicked, choose } = useRace();
	const pairs = trains
		.flatMap((train) => train.drivers.slice(1).map((behind, i) => ({ train, ahead: train.drivers[i], behind, gap: train.cars[i + 1].interval, place: train.position + i })))
		.map((pair) => ({ ...pair, odds: race.odds(pair.behind, pair.ahead, second) }))
		.sort((a, b) => (b.odds?.chance ?? -1) - (a.odds?.chance ?? -1));
	const why = race.hasOdds ? whyNoOdds(race.lapAt(second), race.totalLaps, race.oddsHorizon) : 'This race has no overtake odds.';
	const none =
		race.resultOnly ? 'Only the result of this race is known, so there are no gaps, fights or odds to show.'
		: settling ? `Fights show here from lap ${FIRST_BATTLE_LAP}, once the pack from the start has spread out.`
		: isNeutralised(race.flagsAt(second)) ? 'Nobody may overtake right now, so there are no fights.'
		: 'No two cars are fighting within a second of each other right now.';
	return (
		<div className="h-full overflow-y-auto px-3 py-3">
			{pairs.length === 0 ?
				<p className="px-1 py-4 text-[15px] text-text-2">{none}</p>
			:	<ul className="space-y-2">
					{pairs.map((pair) => (
						<li key={`${pair.behind}-${pair.ahead}`}>
							<button
								type="button"
								onClick={() => {
									setPicked(pair.train.drivers);
									choose(pair.behind);
								}}
								className="flex w-full items-center gap-3 rounded-xl border border-white/12 bg-white/5 p-3 text-left transition-colors hover:border-white/35 hover:bg-white/9"
							>
								<span aria-hidden className="flex flex-col gap-1 self-stretch">
									<span className="w-1 flex-1 rounded-full" style={{ background: race.drivers[pair.behind].color }} />
									<span className="w-1 flex-1 rounded-full" style={{ background: race.drivers[pair.ahead].color }} />
								</span>
								<span className="min-w-0 flex-1">
									<span className="block truncate text-[15px] font-bold">{race.short(pair.behind)} on {race.short(pair.ahead)}</span>
									<span className="block text-[13px] text-text-2">
										For {ordinal(pair.place)}, <span className="tabular-nums">{gapText(pair.gap, 3)}</span> {TREND_WORDS[trendOf(race, pair.ahead, pair.behind, second)]}
									</span>
								</span>
								<Odds odds={pair.odds} horizon={race.oddsHorizon} />
							</button>
						</li>
					))}
				</ul>
			}
			{why && !race.resultOnly && <p className="mt-3 px-1 text-[13px] text-text-2">{why}</p>}
			{!race.resultOnly && <AnyTwo key={race.header.version} second={second} />}
			<details className="mt-4 rounded-xl border border-white/10 bg-white/4 px-4 py-3 text-[13px] text-text-2">
				<summary className="cursor-pointer text-sm font-semibold text-white">How the odds work</summary>
				<p className="mt-2">
					A model looks at the gap, the pace of the last laps, both cars’ tyres and the circuit, and gives the chance of a pass within {race.oddsHorizon} laps. It runs once a lap, from what was known at that moment, so it can’t see what happens next.
				</p>
			</details>
		</div>
	);
}

/** The simulator: any car behind any other. Neighbours come with the race; others are worked out. */
function AnyTwo({ second }) {
	const { race, year, round, car } = useRace();
	const [pair, setPair] = useState({ attacker: null, target: null });
	const [state, setState] = useState(null);
	const board = (race.board(second) ?? []).filter((row) => row.active && !row.finished);
	const attacker = board.find((row) => row.id === (pair.attacker ?? car));
	const target = board.find((row) => row.id === pair.target);
	const lap = race.lapAt(second) - 1;
	const blocked =
		!attacker || !target ? 'Choose the car behind and the car ahead.'
		: attacker.position <= target.position ? `${race.short(attacker.id)} is already ahead of ${race.short(target.id)}.`
		: whyNoOdds(Math.max(lap, 0), race.totalLaps, race.oddsHorizon);
	const options = board.map((row) => ({ value: row.id, label: race.drivers[row.id].surname, note: ordinal(row.position) }));

	const ask = async () => {
		setState({ busy: true });
		try {
			const answer = await getOvertakeProbabilities(year, round, { lap, attackerDriver: attacker.id, targetDriver: target.id });
			const found = answer.selected_pair;
			setState(found ? { found, lap, names: [race.short(attacker.id), race.short(target.id)] } : { message: answer.selected_pair_message ?? 'The model has no answer for these two on this lap.' });
		} catch (error) {
			setState({ message: error.message });
		}
	};

	return (
		<section className="mt-4 rounded-xl border border-white/12 bg-white/4 p-4">
			<h2 className="text-[15px] font-bold">Try any two cars</h2>
			<div className="mt-3 grid gap-3">
				<Select label="Car behind" value={attacker?.id} options={options} onChange={(value) => setPair({ ...pair, attacker: value })} />
				<Select label="Car ahead" value={target?.id} options={options} onChange={(value) => setPair({ ...pair, target: value })} />
			</div>
			{blocked && <p className="mt-3 text-[13px] text-text-2">{blocked}</p>}
			<Button look="glass" size="sm" className="mt-3 w-full" disabled={Boolean(blocked)} busy={state?.busy} onClick={ask}>
				Work out the odds
			</Button>
			<div aria-live="polite">
				{state?.message && <p className="mt-3 text-[13px] text-text-2">{state.message}</p>}
				{state?.found && (
					<p className="mt-3 text-[15px]">
						<span className="text-3xl font-extrabold tabular-nums">{Math.round(state.found.p_overtake * 100)}%</span>
						<span className="mt-1 block text-[13px] text-text-2">
							that {state.names[0]} passes {state.names[1]} within {race.oddsHorizon} laps, as of lap {state.lap}.{' '}
							{state.found.cars_between > 0 && `${state.found.cars_between} ${state.found.cars_between === 1 ? 'car is' : 'cars are'} between them.`}
						</span>
					</p>
				)}
			</div>
		</section>
	);
}
