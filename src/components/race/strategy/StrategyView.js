'use client';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { teamVars } from '@/lib/color';
import { ordinal } from '@/lib/race/names';
import { rejoinAt } from '@/lib/race/calls';
import { useState } from 'react';
import { FaHeadset } from 'react-icons/fa';
import RaceDesk, { Card } from '../RaceDesk';
import { useClock, useRace, useSecond } from '../RaceProvider';
import { OnlyResult } from '../RaceGate';
import GoToLap from '../GoToLap';
import Call from './Call';
import Details from './Details';
import FullPlan from './FullPlan';
import Opinions from './Opinions';
import { Finishes, GapChart, Plans } from './Outlook';
import Stints from './Stints';
import { useEngineer } from './useEngineer';

const KEYS = [
	['Enter', 'Ask the engineer'],
	['V', 'Next rival'],
];
const NORMAL_STOP = 22;

/** What should this car do now? One call, what it rests on, and who sees it differently. */
export default function StrategyView() {
	const { race } = useRace();
	return race.resultOnly ? <OnlyResult>The race engineer works from every lap driven so far.</OnlyResult> : <Desk />;
}

function Desk() {
	const { race, clock, car: chosenCar, chosen, setChosen, choose } = useRace();
	const second = useSecond();
	const playing = useClock((now) => now.playing);
	const [planName, setPlanName] = useState(null);

	const board = race.board(second);
	const running = (board ?? []).filter((row) => row.active);
	const car = chosenCar ?? running[1]?.id ?? running[0]?.id ?? race.grid[0];
	const row = board?.find((one) => one.id === car);
	const at = running.findIndex((one) => one.id === car);
	// Only laps that are over: the engineer must not see the one being driven.
	const lap = second >= race.end ? race.totalLaps : Math.max(0, race.lapAt(second) - 1);
	/** Without a full lap after this one there is nothing to work out. */
	const drivesOn = (id) => (race.drivers[id]?.lapsDone ?? Infinity) > lap;
	const beside = (running.slice(0, Math.max(0, at)).findLast((one) => drivesOn(one.id)) ?? running.slice(at + 1).find((one) => drivesOn(one.id)))?.id ?? null;
	const wanted = chosen.find((id) => id !== car && drivesOn(id) && running.some((one) => one.id === id));
	const rival = wanted ?? beside;
	const { answer, rules, model, error, busy, ask, canAsk } = useEngineer(car, rival, lap, drivesOn(car));
	const name = (id) => race.drivers[id]?.surname ?? id;

	const setRival = (id) => setChosen([car, id]);
	const nextRival = () => {
		const others = running.filter((one) => one.id !== car);
		if (!others.length) return;
		setRival(others[(others.findIndex((one) => one.id === rival) + 1) % others.length].id);
	};
	const pickCar = (id) => {
		if (id === car && chosenCar) return;
		setPlanName(null);
		if (chosenCar) choose(id);
		else setChosen([id]);
	};

	const over = second >= race.end;
	const plan = answer?.plans.find((one) => one.plan === planName) ?? answer?.best;
	const old = answer && answer.decision_lap !== lap;
	const loss = answer?.model?.pit_loss_now_s ?? answer?.model?.pit_loss_s;
	const stopped = race.flagsAt(second).some((flag) => flag.type === 'Red');
	const rejoin = !over && !stopped && second > 0 ? rejoinAt(board, car, loss ?? NORMAL_STOP) : null;
	const idle =
		over ? { title: 'The race is over', text: 'Go back to any lap and ask what the car should do next.' }
		: !row?.active ? { title: 'Out of the race', text: `${name(car)} is no longer driving. Choose another car in the order.` }
		: lap < 1 ? { title: 'Lights out first', text: 'The engineer needs laps to learn from. Play the race, or go to a later lap.' }
		: lap < race.totalLaps - 1 && !drivesOn(car) ? { title: 'No call on this lap', text: `The engineer has no full lap of ${name(car)} to start from. Try an earlier lap.` }
		: lap >= race.totalLaps - 1 ? { title: 'Too late to stop', text: 'There is no lap left on which a stop could pay off.' }
		: { title: 'Ask the engineer', text: `It simulates every plan for ${name(car)} from lap ${lap + 1} to the flag, from the laps driven so far.` };

	const people = (list) => list.map((one) => ({ value: one.id, label: name(one.id), note: ordinal(one.position) }));
	const pickers = (
		<div className="flex flex-wrap items-end gap-3">
			<Select label="Car" value={car} options={people(running)} onChange={pickCar} className="w-full max-w-52 min-w-40 flex-1" />
			<Select label="Against" value={rival} options={people(running.filter((one) => one.id !== car))} onChange={setRival} className="w-full max-w-52 min-w-40 flex-1" />
		</div>
	);
	const button = (
		<Button look="red" onClick={ask} busy={busy} disabled={!canAsk || !row?.active} className="w-full sm:w-auto">
			{!busy && <FaHeadset aria-hidden />}
			{old ? `Ask again for lap ${lap + 1}` : 'Ask the engineer'}
		</Button>
	);
	const call = (
		<>
			<Call race={race} car={car} row={row} answer={answer} error={error} busy={busy} idle={idle} />
			{(lap < 1 || over) && <div className="mt-3"><GoToLap /></div>}
			{rejoin && (
				<p className="mt-3 text-[15px] text-text-2">
					<span className="font-semibold text-white">Stopping this moment:</span> back out {ordinal(rejoin.place)}
					{rejoin.behind ? `, ${rejoin.gap.toFixed(1)} seconds behind ${name(rejoin.behind)}` : ', still in front'}.
				</p>
			)}
		</>
	);
	const color = race.drivers[car].color;
	const outlook = answer?.can_call && plan && (
		<>
			<Card title="Where it could finish" lead={plan === answer.best ? 'With the best plan' : `If they ${plan.plan.charAt(0).toLowerCase()}${plan.plan.slice(1)}`}>
				<Finishes plan={plan} color={color} />
			</Card>
			{answer.target && plan.gap && (
				<Card title={`Gap to ${name(answer.target)}`}>
					<GapChart race={race} answer={answer} plan={plan} second={second} />
				</Card>
			)}
		</>
	);
	const plans = answer?.can_call && plan && (
		<>
			<Card title="Plans" lead="Choose one to see it in the charts.">
				<Plans answer={answer} chosen={plan} onChoose={setPlanName} name={name} />
				<details className="mt-3 text-[13px] text-text-2">
					<summary className="inline-flex min-h-9 cursor-pointer items-center rounded-lg px-2 text-sm font-semibold text-white/85 hover:text-white">How the engineer works</summary>
					<p className="mt-1 max-w-3xl px-2">
						It learns each car’s pace and the wear of each tyre from the {answer.model.laps_used} normal laps driven so far, then drives the rest of the race hundreds of times for every plan. Other cars stop only when the rules or their tyres force them to. A car needs to be 0.8 seconds a lap faster to pass. It has no rain, no new safety car and no mistakes in it.
					</p>
				</details>
			</Card>
			<Card title="Second opinions">
				<Opinions race={race} answer={answer} rules={rules} model={model} name={name} />
			</Card>
		</>
	);
	const wantStints = board && (
		<Card title="Tyres so far" lead="One block for each set.">
			<Stints race={race} board={board} second={second} car={chosenCar} onChoose={pickCar} />
		</Card>
	);
	const details = (
		<Card title="The race so far">
			<Details race={race} second={second} car={car} cars={[car, rival].filter(Boolean)} onChoose={pickCar} answer={answer} />
		</Card>
	);
	const whole = (
		<Card title="Plan the whole race" lead="From lights to flag: how many stops, and on which tyres?">
			<FullPlan />
		</Card>
	);
	const none = !answer?.can_call && <p className="panel px-5 py-8 text-center text-[15px] text-text-2">{busy ? 'Working it out.' : 'Ask the engineer first: the charts come with the call.'}</p>;
	const vars = teamVars(color);

	return (
		<RaceDesk
			keys={{ Enter: () => ask(), v: nextRival }}
			keyList={KEYS}
			lamps={{ '--lamp-a': vars['--c'], '--lamp-b': '225 6 0' }}
			action={button}
			parts={[
				{ value: 'call', label: 'Call', body: <>{pickers}{call}</> },
				{ value: 'charts', label: 'Charts', body: <>{none}{outlook}{details}</> },
				{ value: 'plans', label: 'Plans', body: <>{none}{plans}{wantStints}{whole}</> },
			]}
		>
			<div className="mb-4 flex flex-wrap items-end justify-between gap-4">
				<div className="min-w-[340px] flex-1">{pickers}</div>
				<div className="flex items-center gap-4">
					{playing && old && <p className="text-[13px] text-text-2">The call below was for lap {answer.decision_lap + 1}.</p>}
					{button}
				</div>
			</div>
			{call}
			<div className="mt-5 grid gap-5 min-[1280px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">{outlook}</div>
			<div className="mt-5 grid items-start gap-5 min-[1280px]:grid-cols-2">{plans}</div>
			<div className="mt-5 grid items-start gap-5 min-[1500px]:grid-cols-2">
				{wantStints}
				{details}
			</div>
			<div className="mt-5">{whole}</div>
		</RaceDesk>
	);
}
