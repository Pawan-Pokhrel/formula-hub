import Morph from '@/components/ui/Morph';
import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';
import { Pair, TeamPills } from './TeamCard';

/** The team page's own opening: the name between its barbed bars, and the car large below. */
export default function TeamHero({ team, label }) {
	const { car, logo } = team;
	return (
		<Morph name={`team-${team.slug}`} part="plate">
			<TeamSurface
				color={team.color}
				data-arrive="go"
				className="team-hero !rounded-3xl"
				bodyClass="@container px-4 py-7 md:px-10 md:py-10"
				ghost={team.position}
				ghostClass="right-3 bottom-16 text-[200px] md:right-[3%] md:text-[340px] xl:text-[440px]"
			>
				{car && (
					<SurfaceCar
						src={car}
						priority
						sizes="(max-width: 1023px) 95vw, 1200px"
						floor="h-10 md:h-14"
						box="inset-x-0 mx-auto bottom-9 h-[20.5cqw] w-[93cqw] md:bottom-12 md:h-[min(19cqw,300px)] md:w-[min(86.3cqw,1362px)]"
						reflection="inset-x-0 mx-auto bottom-[calc(36px-20.5cqw)] h-[20.5cqw] w-[93cqw] md:bottom-[calc(48px-min(19cqw,300px))] md:h-[min(19cqw,300px)] md:w-[min(86.3cqw,1362px)]"
					/>
				)}
				<div className={`relative z-10 flex flex-col items-center text-center ${car ? 'pb-[calc(20.5cqw+14px)] md:pb-[calc(min(19cqw,300px)+12px)]' : 'min-h-[230px]'}`}>
					{logo && (
						<span aria-hidden className="grid h-14 w-14 place-items-center rounded-full border border-white/25 bg-black/30 md:h-16 md:w-16">
							<Image src={logo} alt="" width={48} height={48} className="h-[68%] w-[68%] object-contain" />
						</span>
					)}
					{label && (
						<p className="mt-3 flex items-center gap-2 text-[15px] font-semibold champion drop-shadow md:text-base">
							<FaTrophy aria-hidden /> {label}
						</p>
					)}
					<div className="mt-3 flex w-full items-center justify-center gap-4 md:gap-7">
						<span aria-hidden className="chevrons h-2.5 max-w-[240px] flex-1 md:h-3.5" />
						<Morph name={`team-${team.slug}`} part="name">
							<h1 className="font-hero text-[30px] leading-none font-black tracking-[-0.03em] drop-shadow-[0_6px_20px_rgb(0_0_0/0.35)] sm:text-5xl md:text-6xl xl:text-[78px]">{team.name}</h1>
						</Morph>
						<span aria-hidden className="chevrons left h-2.5 max-w-[240px] flex-1 md:h-3.5" />
					</div>
					<Pair drivers={team.pair} large className="mt-5 justify-center gap-x-8 gap-y-2 md:mt-6" />
					<TeamPills team={team} className="mt-4 justify-center md:mt-5 md:[&_.pill]:px-4 md:[&_.pill]:text-base" />
				</div>
			</TeamSurface>
		</Morph>
	);
}
