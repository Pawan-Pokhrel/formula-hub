import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import { getDriverCardImage } from '@/lib/drivers';
import { getCarImage } from '@/lib/teams';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';

/**
 * Whoever won last, on their colour: the last race in season, the championship after it.
 * `who` is { name, code, team, color, number, face, facts, label, gold, href }.
 */
export default function WinnerPlate({ who, as: Title = 'h2' }) {
	const [first, ...rest] = who.name.split(' ');
	const surname = rest.join(' ') || first;
	const photo = who.face ? getDriverCardImage(who.code) : null;
	return (
		<TeamSurface
			color={who.color}
			kind="driver"
			href={who.href}
			className="winner-plate h-[300px] !rounded-3xl md:h-[340px] min-[1800px]:h-[390px]"
			bodyClass="@container px-5 py-6 md:px-10 md:py-9"
			ghost={who.number}
			ghostClass="right-[30%] -top-2 hidden text-[320px] md:block min-[1800px]:text-[380px]"
		>
			{photo && (
				<span aria-hidden className="surface-photo absolute right-0 bottom-0 z-[1] h-[200px] w-[150px] md:right-[2%] md:h-[104%] md:w-[300px]">
					<Image src={photo} alt="" fill sizes="(max-width: 767px) 150px, 300px" className="object-cover object-top" priority />
				</span>
			)}
			<SurfaceCar
				src={getCarImage(who.team)}
				priority
				sizes="(max-width: 767px) 70vw, 620px"
				floor="h-9 md:h-12"
				box="left-3 bottom-4 h-[62px] w-[230px] md:left-auto md:right-[17%] md:bottom-7 md:h-[min(13cqw,190px)] md:w-[44cqw]"
				reflection="left-3 -bottom-[46px] h-[62px] w-[230px] md:left-auto md:right-[17%] md:bottom-[calc(28px-min(13cqw,190px))] md:h-[min(13cqw,190px)] md:w-[44cqw]"
			/>
			<div className="relative z-10">
				<p className={`flex items-center gap-2 text-[15px] font-semibold drop-shadow md:text-base ${who.gold ? 'text-gold' : 'text-white/95'}`}>
					<FaTrophy aria-hidden /> {who.label}
				</p>
				<Title className="mt-2.5 drop-shadow-[0_6px_20px_rgb(0_0_0/0.4)]">
					{rest.length > 0 && <span className="block pl-0.5 font-script text-[36px] leading-none md:text-[58px]">{first} </span>}
					<span className="block font-hero leading-[0.92] font-black tracking-[-0.03em] uppercase" style={{ fontSize: `clamp(34px, ${Math.min(8.6, 70 / Math.max(surname.length, 6)).toFixed(2)}cqw, 118px)` }}>
						{surname}
					</span>
				</Title>
				<p className="mt-4 flex flex-wrap gap-2">
					{who.facts.map((fact, i) => (
						<span key={fact} className={`pill md:text-base ${i > 1 ? 'max-md:hidden' : ''}`}>
							{fact}
						</span>
					))}
				</p>
			</div>
		</TeamSurface>
	);
}
