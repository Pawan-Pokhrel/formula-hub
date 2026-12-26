import Link from '@/components/common/IntentLink';
import { teamVars } from '@/lib/color';
import { points } from '@/lib/season';

const SHADES = ['bg-[rgb(var(--c))]', 'bg-[rgb(var(--l))]', 'bg-white/70', 'bg-white/40'];

/** Who brought the points in: one bar for the team, cut by driver. */
export default function PointsSplit({ color, drivers, total }) {
	const scorers = drivers.filter((driver) => driver.points > 0);
	return (
		<div style={teamVars(color)}>
			{scorers.length > 0 && (
				<div aria-hidden className="chart-bar flex h-12 gap-1 overflow-hidden rounded-xl md:h-14">
					{scorers.map((driver, i) => (
						<span key={driver.driver_id} className={`${SHADES[Math.min(i, 3)]} min-w-1`} style={{ flexGrow: driver.points, flexBasis: 0 }} />
					))}
				</div>
			)}
			<ul className="mt-6 divide-y divide-white/10">
				{drivers.map((driver) => {
					const shade = scorers.indexOf(driver);
					return (
						<li key={driver.driver_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-3">
							<span aria-hidden className={`h-3 w-3 rounded-full ${shade < 0 ? 'border border-white/40' : SHADES[Math.min(shade, 3)]}`} />
							<span className="font-semibold">
								{driver.slug ?
									<Link href={`/drivers/${driver.slug}`} className="inline-flex min-h-6 items-center underline-offset-4 hover:underline">
										{driver.name}
									</Link>
								:	driver.name}
							</span>
							<span className="tabular-nums">
								<span className="text-lg font-bold">{points(driver.points)}</span>
								{total > 0 && <span className="ml-2 inline-block w-11 text-right text-text-2">{Math.round((driver.points / total) * 100)}%</span>}
							</span>
							<span className="col-start-2 text-[15px] text-text-2">
								{driver.races} {driver.races === 1 ? 'race' : 'races'}, {driver.wins} {driver.wins === 1 ? 'win' : 'wins'}, {driver.podiums} {driver.podiums === 1 ? 'podium' : 'podiums'}
								{driver.best && `, best P${driver.best}`}
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
