import Flag from '@/components/ui/Flag';
import Morph from '@/components/ui/Morph';
import TeamSurface from '@/components/ui/TeamSurface';
import { getDriverCardImage } from '@/lib/drivers';
import { origin } from '@/lib/nationality';
import { points } from '@/lib/season';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';

/** Widest the surname can be drawn without touching the photo, whatever its length. */
export const surnameSize = (surname, low, share, high) => `clamp(${low}px, ${Math.min(10, share / Math.max(surname.length, 6)).toFixed(2)}cqw, ${high}px)`;

/**
 * The driver on their own stage: first name in script, surname as large as it goes, their number
 * behind them. The Drivers page opens with it for the leader, and each driver page starts with it.
 */
export default function DriverHero({ driver, href, label, gold = false, as: Title = 'h1', children }) {
	const [first, ...rest] = driver.fullName.split(' ');
	const surname = rest.join(' ') || first;
	const { country, flag } = origin(driver.nationality);
	const photo = getDriverCardImage(driver.code);
	return (
		<Morph name={`driver-${driver.slug}`} part="plate">
			<TeamSurface
				color={driver.color}
				kind="driver"
				href={href}
				data-arrive="wait"
				className="driver-hero h-[500px] !rounded-3xl md:h-[520px] min-[1800px]:h-[580px]"
				bodyClass="@container px-5 pt-7 pb-6 md:py-10 md:pr-10 md:pl-24"
				ghost={driver.number}
				ghostClass="bottom-24 left-2 text-[260px] md:top-10 md:right-[1%] md:bottom-auto md:left-auto md:text-[500px]"
			>
				<span aria-hidden className="lane-marks max-md:hidden" />
				{photo && (
					<Morph name={`driver-${driver.slug}`} part="photo">
						<span aria-hidden className="surface-photo absolute -right-3 bottom-0 z-[1] h-[285px] w-[210px] md:right-[3%] md:h-[96%] md:w-[min(38%,400px)]">
							<Image src={photo} alt="" fill sizes="(max-width: 767px) 210px, 400px" className="object-cover object-top" priority />
						</span>
					</Morph>
				)}
				<div className="relative z-10 flex h-full flex-col items-start md:justify-center">
					{label && (
						<p className={`mb-3 flex items-center gap-2 text-base font-semibold drop-shadow ${gold ? 'text-gold' : 'text-white/90'}`}>
							{gold && <FaTrophy aria-hidden />} {label}
						</p>
					)}
					<p className="text-sm font-semibold tracking-[0.14em] uppercase md:text-[15px]">{driver.teamName}</p>
					<Morph name={`driver-${driver.slug}`} part="name">
						<Title className="mt-3 drop-shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
							<span className="block pl-1 font-script text-[46px] leading-[1.05] md:text-[84px]">{first}</span>{' '}
							<span className="block font-hero leading-[0.88] font-black tracking-[-0.03em] uppercase" style={{ fontSize: surnameSize(surname, 40, 126, 152) }}>
								{surname}
							</span>
						</Title>
					</Morph>
					{country && (
						<p className="mt-5 flex items-center gap-3 text-[15px] font-semibold md:mt-7">
							<Flag code={flag} /> {country}
						</p>
					)}
					<p className="mt-4 flex flex-wrap gap-2.5 max-md:max-w-[190px] max-md:flex-col max-md:items-start md:mt-6">
						{driver.position && (
							<span className="pill md:px-4 md:py-1.5 md:text-base">
								<FaTrophy aria-hidden /> P{driver.position}
							</span>
						)}
						{driver.points !== null && driver.points !== undefined && <span className="pill md:px-4 md:py-1.5 md:text-base">{points(driver.points)} points</span>}
						{driver.wins > 0 && (
							<span className="pill md:px-4 md:py-1.5 md:text-base">
								{driver.wins} {driver.wins === 1 ? 'win' : 'wins'}
							</span>
						)}
					</p>
					{children}
				</div>
			</TeamSurface>
		</Morph>
	);
}
