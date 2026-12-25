import Link from '@/components/common/IntentLink';
import TyreRing from '@/components/ui/TyreRing';
import { compareWords, opinions, percent } from '@/lib/race/calls';

const say = (one, lap) => {
	if (!one.stop) return 'Stay out';
	if (one.stop <= lap + 1) return 'Stop now';
	return `Stop around lap ${one.stop}`;
};

/** The three calls side by side, and what the trained model looked at. */
export default function Opinions({ race, answer, rules, model, name }) {
	const { decision_lap: lap, total_laps: totalLaps } = answer;
	const facts = model?.prediction;
	const list = opinions({ answer, rules, model: facts, lap, totalLaps });
	const team = facts?.teammate_abbr;
	const pace = model?.pace_vs_field;
	const looked = facts && [
		[`It thinks ${name(answer.driver)} would rejoin`, `P${facts.projected_rejoin_position}`],
		['Car ahead after a stop', facts.projected_rejoin_gap_ahead >= 90 ? 'Nobody near' : `${facts.projected_rejoin_gap_ahead.toFixed(1)} s${facts.dirty_air_alert ? ', in its dirty air' : ''}`],
		['Pace against the field', Number.isFinite(pace) ? `${Math.abs(pace).toFixed(1)} s a lap ${pace < 0 ? 'faster' : 'slower'}` : null],
		['Tyre wear, last three laps', Number.isFinite(model.race_state_features?.deg_rate_3) ? `${model.race_state_features.deg_rate_3 > 0 ? '+' : '−'}${Math.abs(model.race_state_features.deg_rate_3).toFixed(2)} s a lap` : null],
		['Teammate', team && race.drivers[team] ? (facts.teammate_conflict ? `${name(team)} is close: they could not both stop at once` : `${name(team)} is not in the way`) : null],
	];
	return (
		<>
			<p className="text-[17px] leading-snug font-semibold">{compareWords(list) ?? 'Only the engineer has an answer here.'}</p>
			<ul className="mt-4 space-y-2.5">
				{list.map((one) => (
					<li key={one.id} className="panel-inset grid items-center gap-x-4 gap-y-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
						<p className="text-[15px] font-semibold">{one.name}</p>
						<p className="flex items-center gap-2 text-lg leading-tight font-bold sm:row-span-2">
							{one.tyre && <TyreRing compound={one.tyre} size={24} />}
							{say(one, lap)}
						</p>
						<p className="text-[13px] text-text-2 max-sm:order-last">
							{one.how}
							{one.sure !== null && one.sure !== undefined && one.id === 'engineer' && `. ${percent(one.sure)} to finish ahead`}
						</p>
					</li>
				))}
			</ul>
			{facts && (
				<p className="mt-4 text-[13px] text-text-2">
					Take the trained model with care: on races it had never seen, it was no better at naming the stop than a fixed guess. <Link href="/models" className="font-semibold text-white underline underline-offset-4">Its marks</Link>
				</p>
			)}
			{looked && (
				<details className="mt-4 text-[15px]">
					<summary className="inline-flex min-h-9 cursor-pointer items-center rounded-lg px-2 text-sm font-semibold text-white/85 hover:text-white">What the trained model looked at</summary>
					<dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
						{looked.filter(([, value]) => value).map(([label, value]) => (
							<div key={label} className="flex justify-between gap-4 border-t border-white/8 py-2">
								<dt className="text-text-2">{label}</dt>
								<dd className="text-right font-semibold tabular-nums">{value}</dd>
							</div>
						))}
					</dl>
				</details>
			)}
		</>
	);
}
