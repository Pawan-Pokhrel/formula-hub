import Link from '@/components/common/IntentLink';
import { teamVars } from '@/lib/color';
import { points } from '@/lib/season';
import Image from 'next/image';

/** The championship as a stretch of road: every car stands where its points have taken it. */
export default function GapLanes({ teams }) {
	const most = teams[0].points;
	return (
		<ol className="panel divide-y divide-white/8 overflow-hidden px-4 md:px-7">
			{teams.map((team) => (
				<li key={team.slug} style={teamVars(team.color)}>
					<Link href={`/teams/${team.slug}`} className="lane group grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-5 py-3 md:grid-cols-[170px_minmax(0,1fr)_120px]">
						<span className="flex items-baseline gap-3 font-semibold md:self-center">
							<span className="w-5 text-right text-text-2 tabular-nums">{team.position}</span> {team.name}
						</span>
						<span className="text-right tabular-nums md:order-3 md:self-center">
							<span className="text-lg font-bold">{points(team.points)}</span>
							<span className="block text-[13px] text-text-2">{team.points === most ? 'points' : `${points(most - team.points)} behind`}</span>
						</span>
						<span aria-hidden className="relative col-span-2 mt-2 block h-9 md:order-2 md:col-span-1 md:mt-0 md:h-12">
							<span className="absolute inset-x-0 bottom-1 border-b border-dashed border-white/20" />
							<span className="absolute bottom-0 left-0 flex h-full items-end" style={{ width: `calc((100% - var(--lane-car)) * ${most ? team.points / most : 0} + var(--lane-car))` }}>
								<span className="mb-1 h-1.5 flex-1 rounded-l-full bg-[linear-gradient(90deg,rgb(var(--c)/0.15),rgb(var(--c)))]" />
								{team.car ?
									<span className="lane-car relative mb-0.5 block">
										<Image src={team.car} alt="" fill sizes="200px" className="object-contain object-bottom" />
									</span>
								:	<span className="lane-car mb-1 block h-4 rounded-r-full bg-[rgb(var(--c))]" />}
							</span>
						</span>
					</Link>
				</li>
			))}
		</ol>
	);
}
