'use client';

import Button from '@/components/ui/Button';
import Tabs from '@/components/ui/Tabs';
import { tyreColor, tyreName, tyreLetter } from '@/components/ui/TyreRing';
import { runSimulation } from '@/lib/api/strategyApi';
import { percent } from '@/lib/race/calls';
import { useState } from 'react';
import { useRace } from '../RaceProvider';
import { stintsOf } from '../replay/DriverPanel';

const STOPS = [1, 2, 3].map((value) => ({ value, label: value === 1 ? '1 stop' : `Up to ${value}` }));
const DRY = ['SOFT', 'MEDIUM', 'HARD'];

function Bar({ stints, total, label }) {
	return (
		<div role="img" aria-label={label} className="flex h-8 gap-[2px]">
			{stints.map((one) => (
				<span key={one.from} className="flex items-center justify-center overflow-hidden rounded-[5px] text-xs font-bold text-black" style={{ width: `${((one.to - one.from + 1) / total) * 100}%`, background: tyreColor(one.compound) }}>
					{(one.to - one.from + 1) / total > 0.1 && `${tyreLetter(one.compound)}${one.to - one.from + 1}`}
				</span>
			))}
		</div>
	);
}

/** The whole race from the start: which stops would have been quickest on paper. */
export default function FullPlan() {
	const { race, year, round, showResults } = useRace();
	const [stops, setStops] = useState(2);
	const [tyres, setTyres] = useState(DRY);
	const [state, setState] = useState({ busy: false });

	const run = async () => {
		setState((now) => ({ ...now, busy: true, error: null }));
		try {
			const plan = await runSimulation({ year, roundNum: round, maxStops: stops, compounds: tyres.length < DRY.length ? tyres : null });
			if (plan.success === false) throw new Error(plan.message);
			setState({ busy: false, plan });
		} catch (error) {
			setState({ busy: false, error });
		}
	};
	const { plan } = state;
	const list = plan ? [plan.optimal_strategy, ...plan.alternative_strategies].filter(Boolean) : [];
	const winner = race.cars.find((car) => race.drivers[car].finish === 1);
	const wins = plan?.monte_carlo?.win_rates ?? {};
	const words = (one) => one.stints.map((stint) => tyreName(stint.compound)).join(', ');
	return (
		<>
			<div className="flex flex-wrap items-center gap-3">
				<Tabs as="choice" size="sm" label="Most stops" items={STOPS} value={stops} onChange={setStops} />
				<fieldset className="flex gap-2">
					<legend className="sr-only">Tyres to use</legend>
					{DRY.map((tyre) => (
						<label key={tyre} className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/6 px-4 text-[13px] font-semibold has-checked:border-white/60 has-checked:bg-white/14">
							<input
								type="checkbox"
								checked={tyres.includes(tyre)}
								onChange={() => setTyres((now) => (now.includes(tyre) ? now.filter((one) => one !== tyre) : DRY.filter((one) => one === tyre || now.includes(one))))}
								className="h-4 w-4 accent-red"
							/>
							{tyreName(tyre)}
						</label>
					))}
				</fieldset>
				<Button look={plan ? 'glass' : 'red'} busy={state.busy} disabled={tyres.length < 2} onClick={run}>{plan ? 'Plan it again' : 'Plan the whole race'}</Button>
				{tyres.length < 2 && <p className="text-[13px] text-text-2">The rules ask for two kinds of tyre.</p>}
			</div>
			<div aria-live="polite">
				{state.error && <p className="mt-4 text-[15px] text-rose-200">{state.error.message}</p>}
				{plan && (
					<>
						<p className="mt-5 text-[17px] font-semibold">
							On paper the quickest is {list[0].num_stops === 1 ? 'one stop' : `${list[0].num_stops} stops`}: {words(list[0]).toLowerCase()}.
						</p>
						<ol className="mt-4 space-y-3">
							{list.map((one, i) => (
								<li key={one.name} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_7rem_8.5rem]">
									<Bar total={race.totalLaps} label={`${words(one)}. ${one.stints.map((stint) => `Laps ${stint.start_lap} to ${stint.end_lap}`).join(', ')}`} stints={one.stints.map((stint) => ({ compound: stint.compound, from: stint.start_lap, to: stint.end_lap }))} />
									<p className="text-[15px] font-semibold tabular-nums sm:text-right">{i === 0 ? 'Quickest' : one.delta_sec < 0.05 ? 'As quick' : `+${one.delta_sec.toFixed(1)} s`}</p>
									<p className="text-[13px] text-text-2 tabular-nums sm:text-right">{wins[one.name] !== undefined && `best in ${percent(wins[one.name])}`}</p>
								</li>
							))}
							{showResults && winner && (
								<li className="grid items-center gap-x-4 gap-y-1 border-t border-white/12 pt-3 sm:grid-cols-[minmax(0,1fr)_16.5rem]">
									<Bar total={race.totalLaps} label={`What ${race.drivers[winner].surname} did to win`} stints={stintsOf(race, winner, race.totalLaps)} />
									<p className="text-[15px] font-semibold">What {race.drivers[winner].surname} did to win</p>
								</li>
							)}
						</ol>
						<p className="mt-4 max-w-3xl text-[13px] text-text-2">
							Tyre wear comes from every lap of this race, so this plan knows more than a team does on Sunday morning. It drives alone, without traffic. “Best in” counts {plan.monte_carlo.runs.toLocaleString('en-GB')} imagined races, where a safety car comes out in {percent(plan.monte_carlo.sc_probability)} of them: that share is our assumption.
						</p>
					</>
				)}
			</div>
		</>
	);
}
