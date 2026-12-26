'use client';

import Link from '@/components/common/IntentLink';
import Select from '@/components/ui/Select';
import { Failed } from '@/components/ui/State';
import { teamVars } from '@/lib/color';
import { doubt, neutralLaps, nextLap, scoreSoFar } from '@/lib/race/forecast';
import { ordinal } from '@/lib/race/names';
import { useMemo } from 'react';
import { Loading, OnlyResult } from '../RaceGate';
import GoToLap from '../GoToLap';
import RaceDesk, { Card } from '../RaceDesk';
import { useClock, useRace, useSecond } from '../RaceProvider';
import { DriverChart, Inputs, RaceErrors } from './Charts';
import Everyone from './Everyone';
import NextLap from './NextLap';
import TryIt from './TryIt';
import { useForecast } from './useForecast';

const FAST = 5;

/** How fast is the next lap, and how far should you trust that? */
export default function ForecastView() {
	const { race } = useRace();
	return race.resultOnly ? <OnlyResult>The model predicts a lap from the laps before it.</OnlyResult> : <Desk />;
}

function Desk() {
	const { race, year, round, car: chosenCar, choose, setChosen } = useRace();
	const second = useSecond();
	const fast = useClock((now) => now.speed > FAST && now.playing);
	const { forecast, card, error, retry } = useForecast();
	const neutral = useMemo(() => neutralLaps(race), [race]);

	if (error) return <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-16"><Failed what="the forecast" error={error} onRetry={retry} /></div>;
	if (!forecast) return <Loading />;

	const board = race.board(second);
	const running = (board ?? []).filter((row) => row.active);
	const car = chosenCar ?? running[0]?.id ?? race.grid[0];
	const row = board?.find((one) => one.id === car);
	const next = nextLap(race, car, forecast, second);
	const score = scoreSoFar(race, car, forecast, second, neutral);
	const spread = forecast.evaluation?.steady?.p90 ?? null;
	const pick = (id) => {
		if (id === car && chosenCar) return;
		if (chosenCar) choose(id);
		else setChosen([id]);
	};
	const driver = race.drivers[car];
	const vars = teamVars(driver.color);

	const picker = <Select label="Driver" value={car} options={(board ?? []).map((one) => ({ value: one.id, label: race.drivers[one.id].surname, note: one.active ? ordinal(one.position) : 'Out' }))} onChange={pick} className="w-full max-w-60" />;
	const early = !next.guess && !next.out && !next.odd;
	const hero = <NextLap race={race} car={car} next={next} spread={spread} warning={next.guess ? doubt(race, next, second) : null} verdict={score.list.at(-1)} still={fast} go={early && <GoToLap />} />;
	const chart = (
		<Card
			title={`${driver.surname}, lap by lap`}
			lead={
				score.laps ?
					`Over ${score.laps} normal ${score.laps === 1 ? 'lap' : 'laps'} the model is ${score.model.toFixed(2)} s off on average, the last lap ${score.simple.toFixed(2)} s. The model was closer on ${score.closer}.`
				:	'Driven laps beside what the model expected.'
			}
		>
			<DriverChart race={race} car={car} score={score} next={next} spread={spread} second={second} />
		</Card>
	);
	const inputs = (
		<Card title="What it used">
			<Inputs race={race} car={car} next={next} row={row} />
		</Card>
	);
	const errors = card?.laps && (
		<Card title="How it does, race by race">
			<RaceErrors card={card} year={year} round={round} />
			{forecast.learned_from_this_season && <p className="mt-2 text-[13px] text-text-2">The forecasts on this page come from the finished model, which has learned from {year} too. So here it can look a little better than it is; the bars above are the fair test.</p>}
			<Link href="/models" className="mt-3 inline-flex min-h-9 items-center font-semibold underline underline-offset-4">Every model and its marks</Link>
		</Card>
	);
	// Before the first forecast this would be a table of dashes.
	const everyone = board && race.lapAt(second) > 5 && (
		<Card title="Every driver" lead="Press a column to sort by it. Misses are in seconds.">
			<Everyone race={race} board={board} forecast={forecast} second={second} neutral={neutral} car={car} onChoose={pick} />
		</Card>
	);
	const own = (
		<details className="panel group p-4 sm:p-5">
			<summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-lg font-bold">
				Try your own numbers
				<span aria-hidden className="text-2xl leading-none font-light transition-transform group-open:rotate-45">+</span>
			</summary>
			<p className="mt-1 mb-4 text-[15px] text-text-2">It starts from the real lap. Change anything and see what the model makes of it.</p>
			<TryIt key={`${car}-${next.lap >= 6}`} race={race} car={car} next={next} row={row} />
		</details>
	);

	return (
		<RaceDesk
			lamps={{ '--lamp-a': vars['--c'], '--lamp-b': '122 43 208' }}
			parts={[
				{ value: 'next', label: 'Next', body: <>{picker}{hero}{own}</> },
				{ value: 'chart', label: 'Chart', body: <>{chart}{inputs}{errors}</> },
				{ value: 'all', label: 'All', body: everyone || <p className="panel px-5 py-8 text-center text-[15px] text-text-2">The first forecasts are for lap 6.</p> },
			]}
		>
			<div className="mb-4">{picker}</div>
			{hero}
			<div className="mt-5 grid items-start gap-5 min-[1280px]:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
				{chart}
				{inputs}
			</div>
			<div className="mt-5 grid items-start gap-5 min-[1280px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
				{everyone || errors}
				<div className="space-y-5">
					{everyone && errors}
					{own}
				</div>
			</div>
		</RaceDesk>
	);
}
