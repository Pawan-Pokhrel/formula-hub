import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import { getDriverCardImage } from '@/lib/drivers';
import { points } from '@/lib/season';
import { getCarImage } from '@/lib/teams';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';

/** Whoever leads, on their team's colour. In gold once nobody can take it from them. */
export default function LeaderPlate({ leader, next, isTeam, champion, label, carYear }) {
	const [first, ...rest] = leader.name.split(' ');
	const surname = isTeam ? leader.name : rest.join(' ') || first;
	const photo = !isTeam && leader.face ? getDriverCardImage(leader.code) : null;
	const car = isTeam && carYear ? getCarImage(leader.name) : null;
	return (
		<TeamSurface
			color={leader.color}
			kind={isTeam ? 'team' : 'driver'}
			className="winner-plate h-[250px] !rounded-3xl md:h-[290px]"
			bodyClass="@container px-5 py-5 md:px-9 md:py-7"
			ghost={isTeam ? '1' : (leader.number ?? leader.code ?? '1')}
			ghostClass={isTeam ? 'right-6 top-6 text-[220px] md:text-[270px]' : 'right-[24%] top-8 hidden text-[260px] sm:block'}
		>
			<p className={`flex items-center gap-2 text-sm font-semibold md:text-base ${champion ? 'champion' : 'text-white/90'}`}>
				{champion && <FaTrophy aria-hidden />} {label}
			</p>
			<h2 className="relative z-10 mt-2 drop-shadow-[0_6px_20px_rgb(0_0_0/0.35)]">
				{!isTeam && rest.length > 0 && <span className="block font-script text-[38px] leading-none md:text-[54px]">{first}</span>}
				<span className="block font-hero leading-[0.92] font-black tracking-[-0.03em] uppercase" style={{ fontSize: `clamp(30px, ${Math.min(10.5, 92 / Math.max(surname.length, 6))}cqw, 92px)` }}>
					{surname}
				</span>
			</h2>
			<p className="relative z-10 mt-4 flex flex-wrap gap-2 md:mt-5">
				<span className="pill md:text-base">{points(leader.total)} points</span>
				<span className="pill md:text-base">
					{leader.winsSoFar} {leader.winsSoFar === 1 ? 'win' : 'wins'}
				</span>
				{next && (
					<span className="pill max-md:hidden md:text-base">
						{next.ahead ? `${points(next.ahead)} ahead of ${isTeam ? next.name : next.name.split(' ').at(-1)}` : `Level with ${isTeam ? next.name : next.name.split(' ').at(-1)}`}
					</span>
				)}
			</p>
			{photo && (
				<span aria-hidden className="surface-photo absolute right-0 bottom-0 z-[1] h-[185px] w-[150px] sm:right-[3%] sm:h-[270px] sm:w-[240px]">
					<Image src={photo} alt="" fill sizes="240px" className="object-cover object-top" priority />
				</span>
			)}
			{car && (
				<SurfaceCar src={car} sizes="(max-width: 700px) 90vw, 640px" priority floor="h-10" box="right-4 bottom-5 left-4 h-20 md:left-auto md:w-[620px] md:h-32" reflection="right-4 -bottom-15 left-4 h-20 md:left-auto md:w-[620px] md:-bottom-27 md:h-32" />
			)}
		</TeamSurface>
	);
}
