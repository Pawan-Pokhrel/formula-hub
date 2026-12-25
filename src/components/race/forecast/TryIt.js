'use client';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { tyreName } from '@/components/ui/TyreRing';
import { predictLapTime } from '@/lib/api/predictionApi';
import { gapText, lapTime } from '@/lib/race/names';
import { toSeconds } from '@/lib/race/session';
import { useState } from 'react';

const TYRES = ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET'].map((value) => ({ value, label: tyreName(value) }));
const FIELD = 'mt-1.5 h-11 w-full rounded-xl border border-white/20 bg-white/6 px-3 text-[15px] font-semibold tabular-nums hover:border-white/40 aria-invalid:border-rose-400';

/** What this lap looked like, as the form's first values. */
function start(race, car, next, row) {
	const tyre = race.tyreOn(car, next.lap);
	return {
		laps: (next.recent ?? []).map((lap) => lapTime(lap.time, 1)),
		tyre: tyre?.compound ?? 'MEDIUM',
		age: String(tyre?.age ?? 5),
		lap: String(next.lap),
		gap: row?.gapAhead ? row.gapAhead.toFixed(1) : '0.0',
	};
}

/** The model with your own numbers. Only what changes its answer is asked. */
export default function TryIt({ race, car, next, row }) {
	const [form, setForm] = useState(() => start(race, car, next, row));
	const [state, setState] = useState({});
	const set = (change) => setForm((now) => ({ ...now, ...change }));

	const laps = form.laps.map(toSeconds);
	const badLap = (time) => time === null || time <= 50 || time >= 200;
	const number = (text, low, high) => {
		const value = Number(text);
		return text.trim() !== '' && value >= low && value <= high ? value : null;
	};
	const [age, lap, gap] = [number(form.age, 0, 60), number(form.lap, 1, race.totalLaps), number(form.gap, 0, 120)];
	const ready = laps.length === 5 && !laps.some(badLap) && age !== null && lap !== null && gap !== null;

	const ask = async (event) => {
		event.preventDefault();
		if (!ready || state.busy) return;
		setState((now) => ({ ...now, busy: true, error: null }));
		try {
			const answer = await predictLapTime({
				driver: car,
				team: race.header.drivers[car].team,
				compound: form.tyre,
				tyre_life: age,
				lap_number: lap,
				total_race_laps: race.totalLaps,
				gap_to_ahead: gap,
				...Object.fromEntries(laps.toReversed().map((time, i) => [`prev_lap_${i + 1}`, time])),
			});
			setState({ busy: false, time: answer.predicted_lap_time_sec, last: laps.at(-1) });
		} catch (error) {
			setState({ busy: false, error });
		}
	};
	if (form.laps.length < 5) return <p className="text-[15px] text-text-2">Go to lap 6 or later: the form starts from five real laps.</p>;
	const change = state.time ? state.time - state.last : 0;
	return (
		<form onSubmit={ask} noValidate>
			<fieldset>
				<legend className="text-[15px] font-semibold">Last five laps, oldest first</legend>
				<div className="mt-1 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
					{form.laps.map((text, i) => (
						<input
							key={i}
							value={text}
							onChange={(event) => set({ laps: form.laps.map((old, at) => (at === i ? event.target.value : old)) })}
							aria-label={i === 4 ? 'Last lap' : `${5 - i} laps ago`}
							aria-invalid={badLap(laps[i]) || undefined}
							autoComplete="off"
							className={FIELD}
						/>
					))}
				</div>
			</fieldset>
			<div className="mt-4 grid grid-cols-2 items-end gap-2.5">
				<Select label="Tyre" value={form.tyre} options={TYRES} onChange={(tyre) => set({ tyre })} />
				{[
					['age', 'Tyre age in laps', age],
					['lap', `Lap, 1 to ${race.totalLaps}`, lap],
					['gap', 'Car ahead, seconds', gap],
				].map(([key, label, value]) => (
					<label key={key} className="text-[13px] text-text-2">
						{label}
						<input inputMode="decimal" autoComplete="off" value={form[key]} onChange={(event) => set({ [key]: event.target.value })} aria-invalid={value === null || undefined} className={`${FIELD} text-white`} />
					</label>
				))}
			</div>
			<div className="mt-4 flex flex-wrap items-center gap-3">
				<Button type="submit" look="red" busy={state.busy} disabled={!ready}>Predict this lap</Button>
				<Button look="quiet" onClick={() => setForm(start(race, car, next, row))}>Back to the real numbers</Button>
			</div>
			<div aria-live="polite" className="mt-4">
				{!ready && <p className="text-[15px] text-rose-200">Laps look like 1:22.3. The other fields need a number that fits this race.</p>}
				{state.error && <p className="text-[15px] text-rose-200">{state.error.message}</p>}
				{state.time && (
					<p className="text-[17px] font-semibold">
						<span className="font-hero text-[34px] leading-none font-black tabular-nums">{lapTime(state.time, 1)}</span>{' '}
						{Math.abs(change) < 0.05 ? 'the same as the last lap' : `${gapText(Math.abs(change), 1).slice(1)} s ${change < 0 ? 'faster' : 'slower'} than the last lap`}
					</p>
				)}
			</div>
		</form>
	);
}
