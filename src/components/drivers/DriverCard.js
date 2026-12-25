import Flag from '@/components/ui/Flag';
import Morph from '@/components/ui/Morph';
import TeamSurface from '@/components/ui/TeamSurface';
import { getDriverCardImage } from '@/lib/drivers';
import { origin } from '@/lib/nationality';
import { points } from '@/lib/season';
import { getTeamLogoPath } from '@/lib/teams';
import Image from 'next/image';
import { surnameSize } from './DriverHero';

/** A driver on their team's colour. Everybody has one; without a photo the number does the work. */
export default function DriverCard({ driver, as: Title = 'h2' }) {
	const [first, ...rest] = driver.fullName.split(' ');
	const surname = rest.join(' ') || first;
	const { country, flag } = origin(driver.nationality);
	const photo = getDriverCardImage(driver.code);
	const logo = getTeamLogoPath(driver.teamName);
	const key = driver.slug ?? driver.code;
	return (
		<Morph name={`driver-${key}`} part="plate">
			<TeamSurface
				color={driver.color}
				kind="driver"
				href={driver.slug && `/drivers/${driver.slug}`}
				data-arrive="wait"
				className="h-[250px] sm:h-[320px] xl:h-[350px]"
				bodyClass="@container p-3.5 sm:p-5"
				ghost={driver.number ?? driver.code}
				ghostClass={`top-12 text-[120px] sm:top-9 sm:text-[230px] xl:text-[280px] ${String(driver.number ?? '00').length === 1 ? 'right-[34%]' : 'right-[-6px]'}`}
			>
				{photo && (
					<Morph name={`driver-${key}`} part="photo">
						<span aria-hidden className="surface-photo absolute -right-4 bottom-0 z-[1] h-[62%] w-[72%] sm:right-0 sm:h-[90%] sm:w-[52%]">
							<Image src={photo} alt="" fill sizes="(max-width: 639px) 130px, 300px" className="object-cover object-top" />
						</span>
					</Morph>
				)}
				<div className="relative z-10 flex h-full flex-col items-start">
					<Morph name={`driver-${key}`} part="name">
						<Title className="leading-[0.98] font-bold tracking-[-0.01em] drop-shadow-[0_2px_10px_rgb(0_0_0/0.4)]">
							<span className="block text-[17px] sm:text-[30px]">{first}</span>{' '}
							<span className="block" style={{ fontSize: surnameSize(surname, 17, 138, 42) }}>
								{surname}
							</span>
						</Title>
					</Morph>
					<p className="mt-1.5 text-[13px] font-semibold sm:text-[15px]">{driver.teamName}</p>
					{driver.number && <p className="mt-2 text-[30px] leading-none font-black italic drop-shadow-[0_3px_14px_rgb(0_0_0/0.4)] sm:mt-3 sm:text-[46px]">{driver.number}</p>}
					<div className="mt-auto grid justify-items-start gap-2.5">
						{country && (
							<p className="flex items-center gap-2 text-[13px] font-semibold drop-shadow max-sm:hidden">
								<Flag code={flag} /> {country}
							</p>
						)}
						{driver.position && (
							<p className="pill max-sm:px-2.5">
								<span className="font-bold">P{driver.position}</span> {points(driver.points)} pts
							</p>
						)}
					</div>
				</div>
				{logo && (
					<span aria-hidden className="absolute top-4 right-4 z-10 grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-black/35 max-sm:hidden">
						<Image src={logo} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
					</span>
				)}
			</TeamSurface>
		</Morph>
	);
}
