import CenterSnapRollerClient from '@/components/navigation/CenterSnapRollerClient';
import { getCareers } from '@/lib/api/driverCareerApi';
import Image from 'next/image';
import Link from '@/components/common/IntentLink';
import { notFound } from 'next/navigation';
import SeasonStats from '@/components/standings/SeasonStats';
import { CURRENT_DRIVERS, getDriverCardImage } from '@/lib/drivers';
import { byTeamOrder, fetchTeamOrder } from '@/lib/teamOrder';
import {
	CURRENT_SEASON,
	getCarImage,
	getTeamBySlug,
	getTeamLogoPath,
	getTeams,
} from '@/lib/teams';

export const revalidate = 300;

const ABOUT_BY_CODE = {
	mer: {
		base: 'Brackley, United Kingdom',
		summary:
			'Factory precision and long-run consistency remain core Mercedes strengths in modern Formula 1.',
	},
	fer: {
		base: 'Maranello, Italy',
		summary:
			'Ferrari blends heritage and raw pace, with a relentless focus on qualifying speed and race execution.',
	},
	rbr: {
		base: 'Milton Keynes, United Kingdom',
		summary:
			'An aggressive, high-downforce philosophy and elite race operations define Red Bull Racing performance.',
	},
	mcl: {
		base: 'Woking, United Kingdom',
		summary:
			'McLaren combines aerodynamic efficiency and strategic discipline to stay in the front-running battle.',
	},
	haas: {
		base: 'Kannapolis, United States',
		summary:
			'Haas focuses on maximizing race weekends through efficient setup direction and opportunistic strategy calls.',
	},
	ast: {
		base: 'Silverstone, United Kingdom',
		summary:
			'Aston Martin emphasizes balanced race pace and tactical flexibility across varied circuit profiles.',
	},
	wil: {
		base: 'Grove, United Kingdom',
		summary:
			'Williams is rebuilding with structured development and steady points-scoring racecraft.',
	},
	rb: {
		base: 'Faenza, Italy',
		summary:
			'Racing Bulls delivers sharp qualifying sessions and dynamic race-day adaptation from a compact operation.',
	},
	alp: {
		base: 'Enstone, United Kingdom',
		summary:
			'Alpine continues to evolve with a technical-first approach and incremental gains over full race distance.',
	},
	aud: {
		base: 'Hinwil, Switzerland',
		summary:
			'Audi enters the grid with long-term factory ambitions centered on efficient engineering cycles.',
	},
	cad: {
		base: 'United States',
		summary:
			'Cadillac brings a new factory-backed identity, targeting rapid growth in race management and pace.',
	},
};

const PEOPLE_BY_CODE = {
	mer: {
		teamPrincipal: 'Toto Wolff',
		ceo: 'Toto Wolff',
		reserveDrivers: ['Valtteri Bottas', 'Frederik Vesti'],
	},
	fer: {
		teamPrincipal: 'Frederic Vasseur',
		ceo: 'Benedetto Vigna',
		reserveDrivers: ['Antonio Giovinazzi', 'Zhou Guanyu'],
	},
	rbr: {
		teamPrincipal: 'Christian Horner',
		ceo: 'Oliver Mintzlaff',
		reserveDrivers: ['Liam Lawson', 'Ayumu Iwasa'],
	},
	mcl: {
		teamPrincipal: 'Andrea Stella',
		ceo: 'Zak Brown',
		reserveDrivers: ["Pato O'Ward", 'Ryo Hirakawa'],
	},
	haas: {
		teamPrincipal: 'Ayao Komatsu',
		ceo: 'Gene Haas',
		reserveDrivers: ['Pietro Fittipaldi'],
	},
	ast: {
		teamPrincipal: 'Mike Krack',
		ceo: 'Martin Whitmarsh',
		reserveDrivers: ['Felipe Drugovich', 'Stoffel Vandoorne'],
	},
	wil: {
		teamPrincipal: 'James Vowles',
		ceo: 'James Vowles',
		reserveDrivers: ['Franco Colapinto'],
	},
	rb: {
		teamPrincipal: 'Laurent Mekies',
		ceo: 'Peter Bayer',
		reserveDrivers: ['Ayumu Iwasa'],
	},
	alp: {
		teamPrincipal: 'Oliver Oakes',
		ceo: 'Luca de Meo',
		reserveDrivers: ['Jack Doohan', 'Paul Aron'],
	},
	aud: {
		teamPrincipal: 'Mattia Binotto',
		ceo: 'Gernot Dollner',
		reserveDrivers: ['TBD'],
	},
	cad: {
		teamPrincipal: 'Graeme Lowdon',
		ceo: 'Dan Towriss',
		reserveDrivers: ['TBD'],
	},
};

const NATIONALITY_FLAG_MAP = {
	australian: 'aus',
	argentine: 'arg',
	brazilian: 'bra',
	british: 'gbr',
	canadian: 'can',
	dutch: 'ned',
	finnish: 'fin',
	french: 'fra',
	german: 'ger',
	italian: 'ita',
	mexican: 'mex',
	monacan: 'mon',
	spanish: 'esp',
	'thai-british': 'tha',
	'thai british': 'tha',
	'new zealander': 'nzl',
};

const NATIONALITY_COUNTRY_MAP = {
	australian: 'Australia',
	argentine: 'Argentina',
	brazilian: 'Brazil',
	british: 'United Kingdom',
	canadian: 'Canada',
	dutch: 'Netherlands',
	finnish: 'Finland',
	french: 'France',
	german: 'Germany',
	italian: 'Italy',
	mexican: 'Mexico',
	monacan: 'Monaco',
	spanish: 'Spain',
	'thai-british': 'Thailand',
	'thai british': 'Thailand',
	'new zealander': 'New Zealand',
};

function getNationalityFlagCode(nationality) {
	if (!nationality) return null;
	const normalized = String(nationality).trim().toLowerCase();
	return NATIONALITY_FLAG_MAP[normalized] || null;
}

function getCountryNameFromNationality(nationality) {
	if (!nationality) return 'Unknown';
	const normalized = String(nationality).trim().toLowerCase();
	return NATIONALITY_COUNTRY_MAP[normalized] || nationality;
}

function darkenHexColor(hexColor, factor = 0.52) {
	const raw = String(hexColor || '')
		.trim()
		.replace('#', '');
	if (!/^[0-9a-fA-F]{6}$/.test(raw)) return '#1f2937';
	const toHex = (value) => value.toString(16).padStart(2, '0');
	const r = Math.max(
		0,
		Math.min(255, Math.round(parseInt(raw.slice(0, 2), 16) * factor))
	);
	const g = Math.max(
		0,
		Math.min(255, Math.round(parseInt(raw.slice(2, 4), 16) * factor))
	);
	const b = Math.max(
		0,
		Math.min(255, Math.round(parseInt(raw.slice(4, 6), 16) * factor))
	);
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgba(hexColor, alpha) {
	const raw = String(hexColor || '')
		.trim()
		.replace('#', '');
	if (!/^[0-9a-fA-F]{6}$/.test(raw)) return `rgba(31,41,55,${alpha})`;
	const r = parseInt(raw.slice(0, 2), 16);
	const g = parseInt(raw.slice(2, 4), 16);
	const b = parseInt(raw.slice(4, 6), 16);
	return `rgba(${r},${g},${b},${alpha})`;
}

function splitDriverName(fullName) {
	const parts = String(fullName || '')
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' };
	return {
		firstName: parts.slice(0, -1).join(' '),
		lastName: parts[parts.length - 1],
	};
}

export async function generateStaticParams() {
	return getTeams().map(({ slug }) => ({ slug }));
}

export default async function TeamDetailPage({ params }) {
	const resolvedParams = await params;
	const selectedTeam = getTeamBySlug(resolvedParams?.slug);
	if (!selectedTeam) notFound();

	const { id: teamId, name: displayName, color: teamColor } = selectedTeam;
	const { base, summary } = ABOUT_BY_CODE[selectedTeam.code];
	const teamDrivers = CURRENT_DRIVERS.filter(
		(driver) => driver.teamId === teamId
	).sort((a, b) => a.number - b.number);

	if (!teamDrivers.length) notFound();

	const [driverCareers, teamCareers, teamOrder] = await Promise.all([
		getCareers('drivers', CURRENT_SEASON),
		getCareers('constructors', CURRENT_SEASON),
		fetchTeamOrder(),
	]);
	const teamCareer = teamCareers?.find(
		(row) => row.constructor_id === teamId
	);

	const darkTeamTone = darkenHexColor(teamColor, 0.34);
	const midTeamTone = darkenHexColor(teamColor, 0.66);
	const teamLogo = getTeamLogoPath(teamId);
	const teamCarImage = getCarImage(teamId);
	const driverNameRow = teamDrivers
		.slice(0, 2)
		.map((driver) => splitDriverName(driver.fullName));
	const activePair = teamDrivers.slice(0, 2);
	const pairCareers = activePair.map((driver) =>
		driverCareers?.find((row) => row.driver_code === driver.code)
	);
	const pairTotal = (field) =>
		pairCareers.every(Boolean) ?
			pairCareers.reduce((sum, row) => sum + row[field], 0).toLocaleString('en-US')
		:	'–';
	const pairCompareHref =
		activePair.length === 2 ?
			`/compare?type=drivers&a=${encodeURIComponent(activePair[0].code)}&b=${encodeURIComponent(activePair[1].code)}&year=${CURRENT_SEASON}`
		:	`/compare?type=drivers&a=${encodeURIComponent(activePair[0]?.code || '')}&year=${CURRENT_SEASON}`;
	const teamPeople = PEOPLE_BY_CODE[selectedTeam.code];
	const teamRecord = [
		['First Season', teamCareer?.debut_year],
		['Seasons Raced', teamCareer?.seasons],
		['Championships', teamCareer?.world_championships],
		['Total Team Wins', teamCareer?.career_wins],
		...(teamCareer?.first_win ?
			[['First Team Win', teamCareer.first_win]]
		:	[
				[
					'Best Finish',
					teamCareer?.best_finish &&
						`P${teamCareer.best_finish} (${teamCareer.best_finish_count} ${teamCareer.best_finish_count === 1 ? 'time' : 'times'})`,
				],
			]),
		['Total Poles', teamCareer?.career_poles],
		['Home Base', base],
	];
	const reserveDriversLabel =
		(
			Array.isArray(teamPeople.reserveDrivers) &&
			teamPeople.reserveDrivers.length
		) ?
			teamPeople.reserveDrivers.join(', ')
		:	'None listed';
	const teamRollerItems = getTeams()
		.sort((a, b) => byTeamOrder(teamOrder)(a.id, b.id))
		.map((team) => ({
			id: team.id,
			href: `/teams/${team.slug}`,
			label: team.name,
			color: team.color,
			logo: getTeamLogoPath(team.id),
		}));

	return (
		<div className="min-h-screen bg-black text-white pt-24 px-6 md:px-12 lg:px-20 bg-[url('/images/FormulaHub-BG.avif')] bg-cover bg-fixed bg-center">
			<div className="fixed inset-0 bg-black/90 z-0" />
			<div className="relative z-10 max-w-[1400px] mx-auto pb-12 animate-fade-in">
				<Link
					href="/teams"
					className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors mb-5"
				>
					Back to Teams
				</Link>

				<div className="mb-4">
					<CenterSnapRollerClient
						items={teamRollerItems}
						activeId={teamId}
						ariaLabel="Team page roller"
					/>
				</div>

				<section
					className="relative overflow-hidden rounded-[28px] border border-white/15"
					style={{
						background: `linear-gradient(140deg, ${hexToRgba(darkTeamTone, 0.98)} 0%, ${hexToRgba(teamColor, 0.86)} 58%, ${hexToRgba(midTeamTone, 0.96)} 100%)`,
						boxShadow: `inset 0 0 0 1px ${hexToRgba(teamColor, 0.35)}`,
					}}
				>
					<div
						className="pointer-events-none absolute inset-0 opacity-55"
						style={{
							backgroundImage:
								'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 14px), repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 18px), linear-gradient(90deg, rgba(255,255,255,0.08) 0%, transparent 46%, rgba(0,0,0,0.2) 100%)',
						}}
					/>

					<div className="relative z-10 border-b border-white/18 px-4 md:px-8 pt-4 md:pt-5 pb-3">
						{teamLogo && (
							<div className="absolute right-4 md:right-7 top-4 z-20 h-12 w-12 rounded-full border border-white/35 bg-black/20 ">
								<Image
									src={teamLogo}
									alt={displayName}
									fill
									sizes="80px"
									className="object-contain p-2"
								/>
							</div>
						)}
						<div className="relative h-[120px] md:h-[150px]">
							<Image
								src={teamCarImage}
								alt={`${displayName} car`}
								fill
								sizes="(max-width: 1024px) 95vw, 76vw"
								className="object-contain object-center"
							/>
						</div>
					</div>

					<div className="relative z-10 border-b border-white/18 px-4 md:px-8 py-4">
						<div className="mx-auto max-w-[760px] flex items-center justify-center gap-3 md:gap-5">
							<div className="h-2.5 flex-1 max-w-[230px] bg-white/88 [clip-path:polygon(0_0,92%_0,100%_50%,92%_100%,0_100%,6%_50%)]" />
							<h1
								className="text-3xl md:text-5xl font-semibold tracking-[-0.02em] text-white whitespace-nowrap"
								style={{
									fontFamily:
										'Sora, Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
								}}
							>
								{displayName}
							</h1>
							<div className="h-2.5 flex-1 max-w-[230px] bg-white/88 [clip-path:polygon(8%_0,100%_0,94%_50%,100%_100%,8%_100%,0_50%)]" />
						</div>
						<div className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[11px] md:text-xs font-semibold text-white/92 tracking-wide">
							{driverNameRow.map((name) => (
								<p key={`${name.firstName}-${name.lastName}`}>
									{name.firstName}{' '}
									<span className="uppercase tracking-[0.08em]">
										{name.lastName}
									</span>
								</p>
							))}
						</div>
					</div>

					<div className="relative z-10 px-4 md:px-8 py-5 md:py-6 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4 md:gap-5">
						<div>
							<p className="text-[11px] uppercase tracking-[0.2em] text-white/80">
								Team Brief
							</p>
							<p className="mt-2 text-sm md:text-base text-white/90 max-w-3xl">
								{summary}
							</p>
						</div>
						<div className="rounded-2xl border border-white/18 bg-black/22 p-3 md:p-4">
							<p className="text-[11px] uppercase tracking-[0.2em] text-white/80">
								Driver Pairings Stats
							</p>
							<div className="mt-3 grid grid-cols-2 gap-2 text-xs md:text-sm">
								<div className="rounded-lg border border-white/12 bg-white/4 px-2.5 py-2">
									<p className="text-white/65">Championships</p>
									<p className="font-semibold text-white">
										{pairTotal('world_championships')}
									</p>
								</div>
								<div className="rounded-lg border border-white/12 bg-white/4 px-2.5 py-2">
									<p className="text-white/65">Wins</p>
									<p className="font-semibold text-white">{pairTotal('career_wins')}</p>
								</div>
								<div className="rounded-lg border border-white/12 bg-white/4 px-2.5 py-2">
									<p className="text-white/65">Podiums</p>
									<p className="font-semibold text-white">{pairTotal('career_podiums')}</p>
								</div>
								<div className="rounded-lg border border-white/12 bg-white/4 px-2.5 py-2">
									<p className="text-white/65">Career Points</p>
									<p className="font-semibold text-white">
										{pairTotal('career_points')}
									</p>
								</div>
							</div>
							<div className="mt-3">
								<Link
									href={pairCompareHref}
									className="inline-flex items-center justify-center rounded-full border border-white/80 bg-black/22 px-4 py-2 text-xs font-semibold text-white hover:bg-black/32 transition-colors"
								>
									Compare Team Drivers
								</Link>
							</div>
						</div>
					</div>
				</section>

				<section className="mt-4 rounded-2xl border border-white/12 bg-black/50 p-5">
					<h2 className="text-lg md:text-xl font-semibold tracking-wide text-white">
						Driver Lineup
					</h2>
					<p className="mt-1 text-sm text-gray-300">
						Current lineup with profile highlights.
					</p>

					<div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
						{teamDrivers.map((driver) => {
							const driverImage = getDriverCardImage(driver.code);
							const flagCode = getNationalityFlagCode(driver.nationality);
							const countryName = getCountryNameFromNationality(
								driver.nationality
							);

							return (
								<Link
									key={driver.slug}
									href={`/drivers/${driver.slug}`}
									className="group relative h-68 rounded-2xl border border-white/14 overflow-hidden p-3.5 cursor-pointer hover:border-white/28 transition-all duration-300"
									style={{
										background: `linear-gradient(112deg, ${hexToRgba(teamColor, 0.9)} 0%, ${hexToRgba(midTeamTone, 0.92)} 52%, rgba(7,7,9,0.95) 100%)`,
									}}
								>
									<div
										className="pointer-events-none absolute inset-0 opacity-60"
										style={{
											backgroundImage:
												'repeating-linear-gradient(0deg, rgba(255,255,255,0.11) 0px, rgba(255,255,255,0.11) 2px, transparent 2px, transparent 14px), repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 2px, transparent 2px, transparent 16px)',
										}}
									/>

									<div className="relative z-10 flex h-full">
										<div className="w-[58%] flex flex-col">
											<h3 className="text-[1.65rem] md:text-[1.8rem] leading-[0.94] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.34)]">
												{driver.fullName.split(' ')[0]}{' '}
												<span className="font-black uppercase">
													{driver.fullName.split(' ').slice(1).join(' ')}
												</span>
											</h3>
											<p className="text-xs md:text-sm font-semibold text-white/85 mt-1">
												{driver.teamName}
											</p>
											<p className="mt-3 text-[2.2rem] leading-none font-black italic text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.35)]">
												{driver.number}
											</p>
											<div className="mt-auto inline-flex items-center gap-2">
												{flagCode && (
													<div className="h-5 overflow-hidden rounded border border-white/25 bg-black/25">
														<Image
															src={`/images/flags/${flagCode}.svg`}
															alt={`${countryName} flag`}
															width={28}
															height={20}
															className="h-full w-auto"
														/>
													</div>
												)}
												<span className="text-xs font-semibold text-white/95 tracking-wide">
													{countryName}
												</span>
											</div>
										</div>

										<div className="w-[42%] relative">
											{teamLogo && (
												<div className="absolute top-0 right-0 z-20 h-11 w-11 rounded-lg bg-black/30 border border-white/20 p-1">
													<Image
														src={teamLogo}
														alt={driver.teamName}
														fill
														sizes="40px"
														className="object-contain p-1"
													/>
												</div>
											)}
											<div className="absolute left-[-16%] top-[5%] h-[228px] w-[124%]">
												<Image
													src={driverImage}
													alt={driver.fullName}
													fill
													sizes="(max-width: 1024px) 42vw, 280px"
													className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
													style={{ objectPosition: '50% 2%' }}
												/>
											</div>
										</div>
									</div>
								</Link>
							);
						})}
					</div>
				</section>

				<section className="mt-6 grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
					<div className="rounded-3xl border border-white/10 bg-white/2 p-6 md:p-8 backdrop-blur-sm">
						<h2 className="text-lg md:text-xl font-semibold tracking-[-0.02em] text-white mb-6">
							Season {CURRENT_SEASON} Stats
						</h2>
						<div className="mt-4">
							<SeasonStats
								kind="team"
								name={displayName}
								color={teamColor}
								year={CURRENT_SEASON}
							/>
						</div>
					</div>

					<div className="rounded-3xl border border-white/10 bg-white/2 p-6 md:p-8 backdrop-blur-sm">
						<h2 className="text-lg md:text-xl font-semibold tracking-[-0.02em] text-white mb-6">
							Team Profile
						</h2>
						<div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3 text-sm">
							{teamRecord.map(([label, value]) => (
								<div
									key={label}
									className="flex flex-col justify-center p-4 rounded-xl bg-white/2 border border-white/5"
								>
									<span className="text-[10px] text-white/40 uppercase tracking-widest mb-1">
										{label}
									</span>
									<span className="text-sm text-white/90 font-medium">
										{value ?? '–'}
									</span>
								</div>
							))}
							<div className="flex flex-col justify-center p-4 rounded-xl bg-white/2 border border-white/5">
								<span className="text-[10px] text-white/40 uppercase tracking-widest mb-1">
									Team Principal
								</span>
								<span className="text-sm text-white/90 font-medium">
									{teamPeople.teamPrincipal}
								</span>
							</div>
							<div className="flex flex-col justify-center p-4 rounded-xl bg-white/2 border border-white/5">
								<span className="text-[10px] text-white/40 uppercase tracking-widest mb-1">
									CEO
								</span>
								<span className="text-sm text-white/90 font-medium">
									{teamPeople.ceo}
								</span>
							</div>
							<div className="flex flex-col justify-center p-4 rounded-xl bg-white/2 border border-white/5 sm:col-span-2">
								<span className="text-[10px] text-white/40 uppercase tracking-widest mb-1">
									Reserve Drivers
								</span>
								<span className="text-sm text-white/90 font-medium">
									{reserveDriversLabel}
								</span>
							</div>
						</div>
						<p className="mt-6 text-sm text-white/50">{summary}</p>
						<p className="mt-2 text-xs text-white/45">
							Results count under the {displayName} name only, not under names the
							team used before.
						</p>
					</div>
				</section>
			</div>
		</div>
	);
}
