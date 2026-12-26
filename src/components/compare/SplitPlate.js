import Link from '@/components/common/IntentLink';
import Morph from '@/components/ui/Morph';
import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import { surnameSize } from '@/components/drivers/DriverHero';
import { getDriverCardImage } from '@/lib/drivers';
import { badgeOf } from '@/lib/compare/compare';
import { points } from '@/lib/season';
import { getCarImage } from '@/lib/teams';
import Image from 'next/image';
import { FaTrophy } from 'react-icons/fa';

const CAR_PHOTOS_FROM = 2026;

const carOf = (row, year, isTeam) => (isTeam && year >= CAR_PHOTOS_FROM ? getCarImage(row.name) : null);

const Car = ({ src }) => (
	<SurfaceCar
		src={src}
		priority
		sizes="(max-width: 767px) 48vw, 760px"
		floor="h-8 md:h-14"
		box="inset-x-[3cqw] bottom-5 h-[21cqw] md:inset-x-[6cqw] md:bottom-9 md:h-[19.5cqw]"
		reflection="inset-x-[3cqw] bottom-[calc(20px-21cqw)] h-[21cqw] md:inset-x-[6cqw] md:bottom-[calc(36px-19.5cqw)] md:h-[19.5cqw]"
	/>
);

/** `passing` is the other side's car: after a swap it is the one that drives out of this side. */
function Side({ row, year, isTeam, right, career, passing }) {
	const [first, ...rest] = row.name.split(' ');
	const surname = isTeam ? row.name : rest.join(' ') || first;
	const photo = !isTeam && row.face ? getDriverCardImage(row.code) : null;
	const car = carOf(row, year, isTeam);
	const page = row.slug && `/${isTeam ? 'teams' : 'drivers'}/${row.slug}`;
	const key = `${isTeam ? 'team' : 'driver'}-${row.slug ?? row.id}`;
	const Name = page ? Link : 'span';
	const picture = photo && (
		<span aria-hidden className={`surface-photo absolute bottom-0 z-[1] h-[80%] w-[96%] lg:h-[96%] md:w-[min(52%,390px)] ${right ? 'left-0 md:left-[11%]' : 'right-0 md:right-[11%]'}`}>
			<Image src={photo} alt="" fill sizes="(max-width: 767px) 48vw, 390px" className="object-cover object-top" priority />
		</span>
	);
	return (
		<TeamSurface
			color={row.color}
			kind="plate"
			data-arrive="go"
			data-who={key}
			data-side={right ? 'b' : 'a'}
			className={`versus-side h-full !rounded-none ${right ? 'versus-right' : 'versus-left'}`}
			bodyClass="@container !border-0"
			ghost={isTeam && row.position ? row.position : badgeOf(row, isTeam)}
			ghostClass={`${(isTeam ? !row.position : !row.number) ? 'text-[62px] md:text-[210px] min-[1800px]:text-[270px]' : 'text-[150px] md:text-[380px]'} top-[68px] md:top-[104px] ${right ? 'right-3 md:right-6' : 'left-3 md:left-6'}`}
		>
			<span aria-hidden className="versus-was" />
			{picture && (
				<Morph name={key} part="photo">
					{picture}
				</Morph>
			)}
			{passing && (
				<span aria-hidden className="versus-passing">
					<Car src={passing} />
				</span>
			)}
			{car && <Car src={car} />}
			<span aria-hidden className={`absolute inset-x-0 bottom-0 z-[2] h-3/5 bg-linear-to-t from-black/75 to-transparent ${car ? 'hidden' : ''}`} />
			<div className={`versus-text relative z-10 flex h-full flex-col p-3.5 md:p-9 ${car ? 'justify-start pt-[68px] md:pt-[108px]' : 'justify-end'} ${right ? 'items-end text-right' : 'items-start'}`}>
				{!isTeam && <p className="text-[11px] leading-tight font-semibold tracking-[0.1em] uppercase drop-shadow md:text-sm md:tracking-[0.14em]">{row.teamName}</p>}
				<Morph name={key} part="name">
					<h2 className="mt-1.5 max-w-full drop-shadow-[0_6px_20px_rgb(0_0_0/0.45)]">
						<Name {...(page && { href: page })} className="block rounded-lg">
							{!isTeam && rest.length > 0 && <span className="block font-script text-[28px] leading-none md:text-[58px]">{first}</span>}{' '}
							<span className={`block font-hero leading-[0.92] font-black tracking-[-0.03em] ${isTeam ? 'text-balance' : 'uppercase'}`} style={{ fontSize: isTeam ? 'clamp(20px, 9cqw, 64px)' : surnameSize(surname, 17, 118, 96) }}>
								{surname}
							</span>
						</Name>
					</h2>
				</Morph>
				<p className={`mt-3 flex flex-wrap gap-1.5 md:mt-4 md:gap-2.5 ${right ? 'justify-end' : ''}`}>
					{row.position && (
						<span className="pill !px-2.5 md:!px-4 md:text-base">
							{row.position === 1 && <FaTrophy aria-hidden />}P{row.position}
							{career && ` in ${year}`}
						</span>
					)}
					{!career && row.points !== null && <span className="pill !px-2.5 md:!px-4 md:text-base">{points(row.points)} points</span>}
				</p>
			</div>
		</TeamSurface>
	);
}

/** Two sides on one plate, cut at an angle, with the score of their fight under it. */
export default function SplitPlate({ a, b, choice, colors, score }) {
	const { isTeam, career, year, yearB } = choice;
	const all = (score.bar?.[0] ?? 0) + (score.bar?.[1] ?? 0);
	return (
		<section aria-label={`${a.name} against ${b.name}`} className="versus relative isolate" style={{ '--a': colors[0], '--b': colors[1] }}>
			<div className="relative overflow-hidden rounded-3xl border border-white/16 bg-black">
				<div className="versus-sides versus-height grid grid-cols-2" data-teams={isTeam || undefined}>
					<Side key={`a-${a.id}`} row={a} year={year} isTeam={isTeam} career={career} passing={carOf(b, yearB, isTeam)} />
					<Side key={`b-${b.id}`} row={b} year={yearB} isTeam={isTeam} career={career} passing={carOf(a, year, isTeam)} right />
				</div>
				<div className="relative border-t border-white/16 bg-[#0b0b0e]">
					{all > 0 && (
						<div aria-hidden className="flex h-1.5 gap-1">
							<span className="chart-bar" style={{ width: `${(score.bar[0] / all) * 100}%`, background: 'var(--a)' }} />
							<span className="flex-1" style={{ background: 'var(--b)' }} />
						</div>
					)}
					<div className="grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3 px-4 py-3 md:px-9 md:py-4">
						<span className="font-hero text-[40px] leading-none font-black tabular-nums md:text-[68px]" style={{ color: 'var(--a)' }}>
							{score.values[0]}
						</span>
						<span className="text-center text-[13px] leading-snug text-pretty text-text-2 md:text-base">
							<span className="block font-semibold text-white">{score.label}</span>
							{score.note}
						</span>
						<span className="text-right font-hero text-[40px] leading-none font-black tabular-nums md:text-[68px]" style={{ color: 'var(--b)' }}>
							{score.values[1]}
						</span>
					</div>
				</div>
			</div>
		</section>
	);
}
