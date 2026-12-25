'use client';

import { useEffect, useRef, useState } from 'react';
import { FaHeadset, FaSyncAlt } from 'react-icons/fa';

import { getEngineerCall } from '@/lib/api/strategyApi';
import { COMPOUND_COLORS } from './constants';

function pct(value) {
	return value == null ? '--' : `${Math.round(value * 100)}%`;
}

function CompoundDot({ compound }) {
	const color = COMPOUND_COLORS[String(compound || 'UNKNOWN').toUpperCase()] || '#666';
	return (
		<span
			className="inline-block w-2.5 h-2.5 rounded-full border border-black/40 shrink-0"
			style={{ backgroundColor: color }}
			aria-hidden="true"
		/>
	);
}

function PlanRow({ plan, isBest, hasTarget }) {
	return (
		<tr className={isBest ? 'bg-emerald-500/10' : ''}>
			<td className="py-1.5 pr-2">
				<span className="flex items-center gap-2 text-white">
					{plan.compound ?
						<CompoundDot compound={plan.compound} />
					:	<span className="w-2.5" />}
					{plan.plan}
				</span>
			</td>
			<td className="py-1.5 px-2 text-right tabular-nums text-gray-200">
				P{plan.expected_position.toFixed(1)}
			</td>
			{hasTarget && (
				<>
					<td className="py-1.5 px-2 text-right tabular-nums text-gray-200">
						{pct(plan.p_finish_ahead_of_target)}
					</td>
					<td className="py-1.5 pl-2 text-right tabular-nums text-gray-400">
						{plan.median_catch_lap ? `L${plan.median_catch_lap}` : '--'}
					</td>
				</>
			)}
		</tr>
	);
}

function ModelFacts({ model }) {
	if (!model) return null;
	const deg = model.deg_s_per_lap || {};
	return (
		<dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-gray-400">
			{Object.entries(deg).map(([compound, value]) => (
				<div key={compound} className="flex items-center justify-between gap-2">
					<dt className="flex items-center gap-1.5">
						<CompoundDot compound={compound} />
						{compound} deg
					</dt>
					<dd className="tabular-nums text-gray-200">{value.toFixed(3)} s/lap</dd>
				</div>
			))}
			<div className="flex justify-between gap-2">
				<dt>Pit loss</dt>
				<dd className="tabular-nums text-gray-200">{model.pit_loss_s} s</dd>
			</div>
			<div className="flex justify-between gap-2">
				<dt>Fuel gain</dt>
				<dd className="tabular-nums text-gray-200">{model.fuel_gain_s_per_lap} s/lap</dd>
			</div>
			{model.gap_to_target_s != null && (
				<div className="flex justify-between gap-2">
					<dt>Gap to target</dt>
					<dd className="tabular-nums text-gray-200">{model.gap_to_target_s} s</dd>
				</div>
			)}
			<div className="flex justify-between gap-2">
				<dt>Laps fitted</dt>
				<dd className="tabular-nums text-gray-200">{model.laps_used}</dd>
			</div>
		</dl>
	);
}

/**
 * Asks the backend simulator what to do now. It runs on demand (a few seconds
 * of Monte Carlo) rather than on every lap tick, so playback stays smooth.
 */
export default function RaceEngineerPanel({ year, roundNum, driver, lap, totalLaps }) {
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);
	const [loading, setLoading] = useState(false);
	const requestRef = useRef(0);

	// A call made for another driver is stale; one for an earlier lap is still
	// worth showing, labelled with its lap.
	useEffect(() => {
		setResult(null);
		setError(null);
	}, [driver, roundNum, year]);

	const canAsk = driver && lap >= 1 && totalLaps && lap < totalLaps - 1;

	const ask = async () => {
		if (!canAsk) return;
		const id = ++requestRef.current;
		setLoading(true);
		setError(null);
		try {
			const data = await getEngineerCall({ year, roundNum, driver, lap });
			if (requestRef.current !== id) return;
			if (data?.success === false) throw new Error(data.detail || 'No call available');
			setResult(data);
		} catch (err) {
			if (requestRef.current !== id) return;
			setError(err?.response?.data?.detail || err?.message || 'The engineer is unavailable.');
		} finally {
			if (requestRef.current === id) setLoading(false);
		}
	};

	const hasTarget = Boolean(result?.target);
	const plans = result?.plans?.slice(0, 5) || [];
	const canCall = result?.can_call !== false;

	return (
		<section className="bg-black/45 backdrop-blur-xl rounded-2xl border border-white/20 p-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
			<div className="flex items-center justify-between gap-3 mb-3">
				<h3 className="text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2">
					<FaHeadset className="text-emerald-400" aria-hidden="true" />
					Race Engineer
				</h3>
				<button
					type="button"
					onClick={ask}
					disabled={!canAsk || loading}
					className="flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
				>
					<FaSyncAlt className={loading ? 'animate-spin' : ''} aria-hidden="true" />
					{loading ? 'Simulating…' : `Call for lap ${lap}`}
				</button>
			</div>

			{!driver && (
				<p className="text-xs text-gray-400">Pick a driver on the timing tower to ask for a call.</p>
			)}
			{driver && !result && !error && !loading && (
				<p className="text-xs text-gray-400">
					Simulates every pit option for {driver} from lap {lap} to the flag, using only laps
					run so far.
				</p>
			)}
			{error && (
				<p role="alert" className="text-xs text-red-300">
					{error}
				</p>
			)}

			{result && (
				<div className="space-y-4" aria-live="polite">
					<div
						className={`rounded-xl border p-3 ${canCall ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-amber-500/40 bg-amber-500/10'}`}
					>
						<p
							className={`text-[10px] uppercase tracking-widest mb-1 ${canCall ? 'text-emerald-400' : 'text-amber-300'}`}
						>
							{result.driver}, lap {result.decision_lap}
							{hasTarget && ` · vs ${result.target}`}
						</p>
						<p className="text-sm leading-relaxed text-white">{result.call}</p>
					</div>

					{canCall && (
					<div className="overflow-x-auto">
						<table className="w-full text-xs">
							<thead>
								<tr className="text-[10px] uppercase tracking-widest text-gray-500">
									<th className="text-left font-medium pb-1 pr-2">Plan</th>
									<th className="text-right font-medium pb-1 px-2">Exp. pos</th>
									{hasTarget && (
										<>
											<th className="text-right font-medium pb-1 px-2">Ahead</th>
											<th className="text-right font-medium pb-1 pl-2">Catch</th>
										</>
									)}
								</tr>
							</thead>
							<tbody className="divide-y divide-white/5">
								{plans.map((plan, i) => (
									<PlanRow key={plan.plan} plan={plan} isBest={i === 0} hasTarget={hasTarget} />
								))}
							</tbody>
						</table>
					</div>
					)}

					<ModelFacts model={result.model} />

					{result.method && (
						<p className="text-[10px] leading-relaxed text-gray-500">{result.method}</p>
					)}
				</div>
			)}
		</section>
	);
}
