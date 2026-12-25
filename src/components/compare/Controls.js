'use client';

import Button from '@/components/ui/Button';
import Photo from '@/components/ui/Photo';
import Select from '@/components/ui/Select';
import Tabs from '@/components/ui/Tabs';
import { logActivity } from '@/lib/api/historyApi';
import { comparisonHref } from '@/lib/compare/compare';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import { FaExchangeAlt, FaLink } from 'react-icons/fa';

const LOG_AFTER_MS = 1800;
const KINDS = [
	{ value: 'drivers', label: 'Drivers' },
	{ value: 'teams', label: 'Teams' },
];
const SPANS = [
	{ value: 'season', label: 'Season' },
	{ value: 'career', label: 'Career' },
];

const optionsOf = (rows, other) =>
	rows.map((row) => ({
		value: row.key,
		label: row.name,
		disabled: row.key === other,
		icon:
			row.logo ? <Image src={row.logo} alt="" width={26} height={26} className="h-6 w-7 object-contain" />
			: <Photo code={row.face ? row.code : null} number={row.badge} color={row.color} size={28} className="!rounded-lg" />,
	}));

/**
 * The choices, with the comparison inside so it can dim while a new one loads. Every choice is
 * a new address, and the page is made on the server from that address alone.
 */
export default function Controls({ choice, years, races, rowsA, rowsB, asOther, activity, header, plate, children }) {
	const router = useRouter();
	const { isAuthenticated } = useAuth();
	const [loading, start] = useTransition();
	const [now, setNow] = useOptimistic(choice);
	const [touched, setTouched] = useState(false);
	const logged = useRef('');

	const go = (changes) => {
		const next = { ...now, ...changes };
		setTouched(true);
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
	const noun = now.isTeam ? 'team' : 'driver';
	return (
		<>
			{header}
			<div className="mb-5 flex flex-wrap items-center gap-3">
				<Tabs label="Compare" as="choice" items={KINDS} value={now.isTeam ? 'teams' : 'drivers'} onChange={(kind) => go({ isTeam: kind === 'teams', a: asOther[0], b: asOther[1] })} />
				<Tabs label="Over" as="choice" className="max-sm:order-1" items={SPANS} value={now.career ? 'career' : 'season'} onChange={(span) => go({ career: span === 'career', yearB: now.year, round: null })} />
				<Button onClick={share} className="ml-auto max-sm:w-11 max-sm:!px-0" aria-label="Copy link to this comparison">
					<FaLink aria-hidden /> <span className="max-sm:hidden">Copy link</span>
				</Button>
			</div>
			<div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>{plate}</div>
			<div className="panel relative z-30 mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-end gap-3 p-4 md:p-5 lg:flex">
				<Select label={`First ${noun}`} value={now.a} options={optionsOf(rowsA, now.b)} onChange={(a) => go({ a })} className="max-lg:col-span-2 lg:flex-1" />
				<button
					type="button"
					aria-label="Swap sides"
					title="Swap sides"
					onClick={() => go({ a: now.b, b: now.a, year: now.yearB, yearB: now.year })}
					className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red shadow-[0_0_22px_rgb(225_6_0/0.55)] transition-colors hover:bg-[#f31a13] max-lg:col-start-3 max-lg:row-span-2 max-lg:row-start-1 max-lg:self-center lg:mb-0.5"
				>
					<FaExchangeAlt aria-hidden className="max-lg:rotate-90" />
				</button>
				<Select label={`Second ${noun}`} value={now.b} options={optionsOf(rowsB, now.a)} onChange={(b) => go({ b })} className="max-lg:col-span-2 max-lg:col-start-1 max-lg:row-start-2 lg:flex-1" />
				{now.career ?
					<>
						<Select label="First, raced in" value={now.year} options={yearOptions} onChange={(year) => go({ year })} className="max-lg:col-start-1 lg:order-first lg:w-32" />
						<Select label="Second, raced in" value={now.yearB} options={yearOptions} onChange={(yearB) => go({ yearB })} className="max-lg:col-span-2 lg:w-36" />
					</>
				:	<>
						<Select label="Season" value={now.year} options={yearOptions} onChange={(year) => go({ year, round: null })} className="max-lg:col-start-1 lg:w-32" />
						<Select
							label="Races"
							value={now.round ?? 0}
							options={[{ value: 0, label: 'Whole season' }, ...races.map((race) => ({ value: race.round, label: race.name }))]}
							onChange={(round) => go({ round: round || null })}
							className="max-lg:col-span-2 lg:w-60"
						/>
					</>
				}
			</div>
			<div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
				{children}
			</div>
		</>
	);
}
