import Morph from '@/components/ui/Morph';
import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import { getDriverCardImage } from '@/lib/drivers';
import { points } from '@/lib/season';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';

export function TeamPills({ team, className = '' }) {
	if (!team.position) return null;
	return (
		<p className={`flex flex-wrap gap-2 ${className}`}>
			<span className="pill">
				<FaTrophy aria-hidden /> P{team.position}
			</span>
			<span className="pill">{points(team.points)} pts</span>
			<span className="pill">
				{team.wins} {team.wins === 1 ? 'win' : 'wins'}
			</span>
		</p>
	);
}

/** First name in script, surname in capitals: the owner's way of writing the pair on a car. */
export function Pair({ drivers, large = false, className = '' }) {
	return (
		<ul className={`flex flex-wrap ${className}`}>
			{drivers.map((driver) => {
				const [first, ...rest] = driver.fullName.split(' ');
				const photo = getDriverCardImage(driver.code);
				return (
					<li key={driver.code} className="flex items-center gap-2.5">
						{photo && (
							<span aria-hidden className={`relative shrink-0 overflow-hidden rounded-full border border-white/30 bg-black/30 ${large ? 'h-11 w-11 md:h-14 md:w-14' : 'h-10 w-10'}`}>
								<Image src={photo} alt="" fill sizes="56px" className="origin-top scale-[1.55] object-cover object-top" />
							</span>
						)}
						<span className="whitespace-nowrap drop-shadow">
							<span className={`mr-1 font-script ${large ? 'text-xl md:text-[28px]' : 'text-[19px]'}`}>{first}</span>{' '}
							<span className={`font-semibold tracking-[0.03em] uppercase ${large ? 'text-base md:text-[22px]' : 'text-[15px]'}`}>{rest.join(' ')}</span>
						</span>
					</li>
				);
			})}
		</ul>
	);
}

/** A team on its own colour, its car on the floor. `hero` is the wide one, for the leader. */
export default function TeamCard({ team, hero = false, label, gold = false }) {
	const { car, logo } = team;
	const size =
		hero ? `!rounded-3xl ${car ? 'h-[360px] md:h-[430px] lg:h-[480px] xl:h-[570px] min-[1800px]:h-[640px]' : 'h-[290px] md:h-[360px]'}`
		: car ? 'h-[312px] sm:h-[350px] min-[1800px]:h-[390px]'
		: 'h-[250px]';
	return (
		<Morph name={`team-${team.slug}`} part="plate">
			<TeamSurface
				color={team.color}
				href={`/teams/${team.slug}`}
				data-arrive="wait"
				className={size}
				bodyClass={`@container ${hero ? 'px-5 py-6 md:px-10 md:py-9' : 'p-5 sm:p-6'}`}
				ghost={team.position}
				ghostClass={hero ? 'right-4 bottom-20 text-[200px] md:right-[3%] md:text-[340px] xl:text-[470px]' : 'right-4 bottom-10 text-[170px] sm:text-[230px]'}
			>
				{car && (
					<SurfaceCar
						src={car}
						priority={hero}
						sizes={hero ? '(max-width: 1023px) 95vw, 1300px' : '(max-width: 1023px) 95vw, 760px'}
						floor={hero ? 'h-9 md:h-12' : 'h-9'}
						box={hero ? 'left-3 bottom-8 h-[21cqw] w-[95cqw] md:left-[3%] md:bottom-11 md:h-[min(20cqw,340px)] md:w-[90cqw]' : 'left-3 bottom-8 h-[20.5cqw] w-[93cqw] sm:left-4'}
						reflection={hero ? 'left-3 bottom-[calc(32px-21cqw)] h-[21cqw] w-[95cqw] md:left-[3%] md:bottom-[calc(44px-min(20cqw,340px))] md:h-[min(20cqw,340px)] md:w-[90cqw]' : 'left-3 bottom-[calc(32px-20.5cqw)] h-[20.5cqw] w-[93cqw] sm:left-4'}
					/>
				)}
				<div className="relative z-10">
					{label && (
						<p className={`mb-2 flex items-center gap-2 text-[15px] font-semibold drop-shadow md:text-base ${gold ? 'text-gold' : ''}`}>
							{gold && <FaTrophy aria-hidden />} {label}
						</p>
					)}
					<Morph name={`team-${team.slug}`} part="name">
						<h2 className={`pr-14 leading-none font-bold tracking-[-0.02em] drop-shadow-[0_4px_18px_rgb(0_0_0/0.35)] ${hero ? 'text-4xl md:text-6xl xl:text-[86px]' : 'text-[30px] sm:text-[40px]'}`}>
							{team.name}
						</h2>
					</Morph>
					<Pair drivers={team.pair} large={hero} className={hero ? 'mt-4 gap-x-7 gap-y-2 md:mt-6' : 'mt-3.5 gap-x-6 gap-y-1.5'} />
					<TeamPills team={team} className={hero ? 'mt-4 xl:absolute xl:right-0 xl:bottom-1 xl:mt-0 xl:[&_.pill]:px-4 xl:[&_.pill]:text-base' : 'mt-3.5'} />
				</div>
				{logo && (
					<span aria-hidden className={`absolute z-10 grid place-items-center rounded-full border border-white/25 bg-black/30 ${hero ? 'top-5 right-5 h-12 w-12 md:top-8 md:right-10 md:h-20 md:w-20' : 'top-5 right-5 h-12 w-12 sm:h-14 sm:w-14'}`}>
						<Image src={logo} alt="" width={56} height={56} className="h-[68%] w-[68%] object-contain" />
					</span>
				)}
			</TeamSurface>
		</Morph>
	);
}
