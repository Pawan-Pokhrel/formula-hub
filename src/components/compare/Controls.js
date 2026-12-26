'use client';

import Button from '@/components/ui/Button';
import Photo from '@/components/ui/Photo';
import Select from '@/components/ui/Select';
import Tabs from '@/components/ui/Tabs';
import { logActivity } from '@/lib/api/historyApi';
import { teamVars } from '@/lib/color';
import { comparisonHref } from '@/lib/compare/compare';
import { getDriverCardImage } from '@/lib/drivers';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import Image, { getImageProps } from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { FaExchangeAlt, FaLink } from 'react-icons/fa';

const LOG_AFTER_MS = 1800;
// As on the card, so the browser picks the same file.
const PHOTO_SIZES = '(max-width: 767px) 48vw, 390px';
const KINDS = [
	{ value: 'drivers', label: 'Drivers' },
	{ value: 'teams', label: 'Teams' },
];
const SPANS = [
	{ value: 'season', label: 'Season' },
	{ value: 'career', label: 'Career' },
];

const surnameOf = (name) => name.split(' ').slice(1).join(' ') || name;

const optionsOf = (rows, other) =>
	rows.map((row) => ({
		value: row.key,
		label: row.name,
		short: row.logo ? undefined : surnameOf(row.name),
		color: row.color,
		disabled: row.key === other,
		icon:
			row.logo ? <Image src={row.logo} alt="" width={26} height={26} className="h-6 w-7 shrink-0 object-contain md:h-8 md:w-9" />
			: <Photo code={row.face ? row.code : null} number={row.badge} color={row.color} size={36} className="!rounded-lg" />,
	}));

/** The colour a side has now, which the next one's colour then floods over. */
const paintOf = (rows, key, angle) => {
	const color = rows.find((row) => row.key === key)?.color;
	if (!color) return undefined;
	const { '--t': t, '--c': c, '--d': d } = teamVars(color);
	return `linear-gradient(${angle}deg, rgb(${t}), rgb(${c}) 54%, rgb(${d})), #000`;
};

/** Gets a driver's photo while their name is only being looked at, so it is there to step in. */
const asked = new Set();
function fetchPhoto(rows, key) {
	const row = rows.find((item) => item.key === key);
	const src = row?.face && getDriverCardImage(row.code);
	if (!src || asked.has(src)) return;
	asked.add(src);
	const { props } = getImageProps({ src, alt: '', fill: true, sizes: PHOTO_SIZES });
	const image = new window.Image();
	image.sizes = props.sizes;
	image.srcset = props.srcSet;
}

/**
 * The choices, with the comparison inside so it can answer while a new one loads: a side that is
 * being replaced walks off at once (`data-leaving`), anything else dims. Every choice is
 * a new address, and the page is made on the server from that address alone.
 */
export default function Controls({ choice, years, races, rowsA, rowsB, asOther, activity, header, plate, ready = false, children }) {
	const router = useRouter();
	const { isAuthenticated } = useAuth();
	const [loading, start] = useTransition();
	const [now, setNow] = useOptimistic(choice);
	const [touched, setTouched] = useState(false);
	const [was, setWas] = useState();
	const [turns, setTurns] = useState(0);
	const logged = useRef('');

	const go = (changes) => {
		const next = { ...now, ...changes };
		setTouched(true);
		setWas({ '--was-a': paintOf(rowsA, choice.a, 115), '--was-b': paintOf(rowsB, choice.b, 245) });
		fetchPhoto(rowsA, next.a);
		fetchPhoto(rowsB, next.b);
		start(() => {
			setNow(next);
			router.replace(comparisonHref(next), { scroll: false });
		});
	};

	// Someone signed in finds the comparisons they made again in their activity.
	const { title, subtitle, image_url, color_hex, reference_url } = activity ?? {};
	useEffect(() => {
		if (!touched || !reference_url || !isAuthenticated || loading || logged.current === reference_url) return undefined;
		const timer = setTimeout(() => {
			logged.current = reference_url;
			logActivity(null, { activity_type: 'Comparison', title, subtitle, image_url, color_hex, reference_url }).catch(() => {});
		}, LOG_AFTER_MS);
		return () => clearTimeout(timer);
	}, [touched, isAuthenticated, loading, title, subtitle, image_url, color_hex, reference_url]);

	const share = async () => {
		const link = new URL(comparisonHref(choice), location.origin).href;
		try {
			await navigator.clipboard.writeText(link);
			toast.success('Link copied. It opens this comparison.');
		} catch {
			toast.error('Copying isn’t allowed here. Copy the address from the browser instead.');
		}
	};

	const yearOptions = years.map((value) => ({ value, label: String(value) }));
	const noun = choice.isTeam ? 'team' : 'driver';
	const sameKind = now.isTeam === choice.isTeam;
	const swapping = now.a === choice.b && now.b === choice.a;
	const leaving = (loading && !swapping && ['a', 'b'].filter((side) => now[side] !== choice[side] || !sameKind).join(' ')) || undefined;
	const [nameA, nameB] = [
		[rowsA, now.a],
		[rowsB, now.b],
	].map(([rows, key]) => {
		const name = rows.find((row) => row.key === key)?.name;
		return !name ? 'Raced' : choice.isTeam ? name : surnameOf(name);
	});
	return (
		<>
			{header}
			<div className="relative z-40 mb-5 flex flex-wrap items-center gap-3">
				<Tabs label="Compare" as="choice" items={KINDS} value={now.isTeam ? 'teams' : 'drivers'} onChange={(kind) => go({ isTeam: kind === 'teams', a: asOther[0], b: asOther[1] })} />
				<Tabs label="Over" as="choice" className="max-sm:order-1" items={SPANS} value={now.career ? 'career' : 'season'} onChange={(span) => go({ career: span === 'career', yearB: now.year, round: null })} />
				<div className="flex gap-3 max-lg:order-2 max-lg:w-full lg:ml-auto">
					{now.career ?
						<>
							<Select label={`${nameA}, raced in`} hideLabel before={`${nameA} in`} value={now.year} options={yearOptions} onChange={(year) => go({ year })} className="flex-1 lg:w-52" />
							<Select label={`${nameB}, raced in`} hideLabel before={`${nameB} in`} value={now.yearB} options={yearOptions} onChange={(yearB) => go({ yearB })} className="flex-1 lg:w-52" />
						</>
					:	<>
							<Select label="Season" hideLabel value={now.year} options={yearOptions} onChange={(year) => go({ year, round: null })} className="w-28 shrink-0" />
							<Select
								label="Races"
								hideLabel
								value={now.round ?? 0}
								options={[{ value: 0, label: 'Whole season' }, ...races.map((race) => ({ value: race.round, label: race.name }))]}
								onChange={(round) => go({ round: round || null })}
								className="flex-1 lg:w-64"
							/>
						</>
					}
				</div>
				<Button onClick={share} className="w-12 !px-0 max-lg:ml-auto" aria-label="Copy link to this comparison" title="Copy link">
					<FaLink aria-hidden />
				</Button>
			</div>
			<div className="relative z-30" style={was} data-leaving={leaving}>
				<div aria-busy={loading} className={`transition-opacity ${loading && !leaving && !swapping ? 'opacity-60' : ''}`}>{plate}</div>
				{ready && (
					<div className="versus-height pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 *:pointer-events-auto md:p-6" data-teams={choice.isTeam || undefined}>
						<Select look="plate" label={`First ${noun}`} hideLabel value={sameKind ? now.a : choice.a} options={optionsOf(rowsA, now.b)} onChange={(a) => go({ a })} onHint={(key) => fetchPhoto(rowsA, key)} className="flex-1 md:max-w-[300px]" />
						<button
							type="button"
							aria-label="Swap sides"
							title="Swap sides"
							onClick={() => {
								setTurns(turns + 1);
								go({ a: now.b, b: now.a, year: now.yearB, yearB: now.year });
							}}
							className={`press absolute inset-0 m-auto grid h-11 w-11 place-items-center rounded-full bg-red shadow-[0_0_0_4px_rgb(0_0_0/0.35),0_0_26px_rgb(225_6_0/0.7)] transition-colors hover:bg-[#f31a13] md:h-14 md:w-14 ${choice.isTeam ? 'max-md:top-9' : ''}`}
						>
							<FaExchangeAlt aria-hidden className={`transition-[rotate] duration-500 ease-[var(--spring-tab)] calm:duration-0 ${turns % 2 ? 'rotate-180' : ''}`} />
						</button>
						<Select look="plate" end label={`Second ${noun}`} hideLabel value={sameKind ? now.b : choice.b} options={optionsOf(rowsB, now.a)} onChange={(b) => go({ b })} onHint={(key) => fetchPhoto(rowsB, key)} className="flex-1 md:max-w-[300px]" />
					</div>
				)}
			</div>
			<div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
				{children}
			</div>
		</>
	);
}
