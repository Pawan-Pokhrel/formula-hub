'use client';

import Link from '@/components/common/IntentLink';
import FamousRaces from '@/components/races/FamousRaces';
import MovingRace from '@/components/races/MovingRace';
import NextRace from '@/components/races/NextRace';
import Button from '@/components/ui/Button';
import PageShell, { Section } from '@/components/ui/PageShell';
import { Slot, Slots } from '@/components/ui/State';
import { toRgb } from '@/lib/color';
import { RACE_VIEWS, raceHref } from '@/lib/nav';
import { AddressWatch, useQuery } from '@/lib/query';
import { CLIPS, FAMOUS } from '@/lib/races/famous';
import { useAuth } from '@/providers/AuthProvider';
import dynamic from 'next/dynamic';
import { Suspense, useEffect } from 'react';
import { FaArrowRight } from 'react-icons/fa';
import LastRace from './LastRace';
import { Headlines } from './News';
import PitCall from './PitCall';
import TitleFight from './TitleFight';
import WinnerPlate from './WinnerPlate';

// Taller than any screen, so what follows it is not seen moving when the page arrives.
const Wait = () => (
	<Slots label="Loading your page" className="min-h-[200vh] space-y-5">
		<Slot className="h-24 max-w-xl" />
		<Slot className="h-80 rounded-3xl" />
		<Slot className="h-96 rounded-3xl" />
	</Slots>
);
const PersonalHome = dynamic(() => import('./PersonalHome'), { loading: Wait });
const HomeSub = dynamic(() => import('./HomeSub'), { loading: Wait });
const VIEWS = ['replays', 'activity', 'news'];

/** What you can do with one race: a line of links under the one that is playing. */
function Views({ clip }) {
	return (
		<ul className="grid grid-cols-2 border-t border-white/12 bg-black/45 lg:grid-cols-4">
			{RACE_VIEWS.map((view, i) => (
				<li key={view.id} className={`border-white/12 ${i % 2 ? 'border-l' : 'lg:border-l lg:first:border-l-0'} ${i > 1 ? 'max-lg:border-t' : ''}`}>
					<Link href={raceHref(clip.year, clip.round, view.id)} className="group flex h-full min-h-16 flex-col justify-center px-5 py-3.5 transition-colors hover:bg-white/8 md:px-7">
						<span className="flex items-center gap-2 text-base font-bold">
							{view.label} <FaArrowRight aria-hidden className="text-xs text-white/70 transition-[translate] group-hover:translate-x-1 calm:transition-none" />
						</span>
						<span className="text-sm text-white/80">{view.note}</span>
					</Link>
				</li>
			))}
		</ul>
	);
}

const FAMOUS_FOUR = FAMOUS.filter((race) => race.name !== 'Spain').slice(0, 4);

function PublicTop({ winner }) {
	return (
		<>
			<header className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
				<div>
					<h1 className="max-w-[17ch] text-[34px] leading-[1.02] font-bold tracking-[-0.03em] text-balance md:max-w-none md:text-[52px] min-[1800px]:text-[60px]">
						Replay a race. See where it was won.
					</h1>
					<p className="mt-3 max-w-2xl text-base text-pretty text-white/85 md:text-lg">
						Every car on the map, second by second. The fights, the pit stops, and what the pit wall could have done instead.
					</p>
				</div>
				<div className="flex flex-wrap gap-2.5">
					<Button look="red" href="/races">
						Choose a race
					</Button>
					<Button href="/register">Create an account</Button>
				</div>
			</header>
			{winner && <WinnerPlate who={winner} />}
		</>
	);
}

/** One line for people without an account, after they have seen what there is. */
function SignUp() {
	return (
		<section aria-labelledby="sign-up" className="panel panel-red mt-12 flex flex-wrap items-center justify-between gap-6 p-7 md:mt-16 md:p-10">
			<div>
				<h2 id="sign-up" className="text-2xl font-bold tracking-[-0.01em] md:text-[32px]">
					Make this page about your drivers
				</h2>
				<p className="mt-2 max-w-xl text-base text-text-2">An account keeps the drivers and teams you follow, the races you saved and what you opened last. Everything else works without one.</p>
			</div>
			<div className="flex flex-wrap gap-2.5">
				<Button look="red" href="/register">
					Create an account
				</Button>
				<Button href="/login">Sign in</Button>
			</div>
		</section>
	);
}

/**
 * Home. Everybody gets the same prepared page; the browser puts the personal top in its place
 * for those who are signed in. `data-reads-account` keeps that swap from being seen.
 */
export default function HomeView({ winner, season, last, next, over, news, plates }) {
	const { isAuthenticated } = useAuth();
	const view = useQuery().get('view');
	const sub = VIEWS.includes(view) ? view : null;
	const lamp = toRgb(winner?.color).join(' ');

	useEffect(() => {
		delete document.documentElement.dataset.account;
	}, []);

	const everybody = (
		<>
			<MovingRace clip={CLIPS.spain} className={isAuthenticated ? 'mt-12 md:mt-16' : 'mt-5'}>
				<Views clip={CLIPS.spain} />
			</MovingRace>
			{!isAuthenticated && (
				<Section title={over ? `How ${over.year} was won` : 'The title fight'} lead="Points after every round. Point at the chart to read one.">
					<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
						<TitleFight season={season} height={430} />
						<div className="grid content-start gap-5 md:max-xl:grid-cols-2 xl:grid-rows-[auto_1fr]">
							<NextRace next={next} over={over} />
							<LastRace last={last} rows={5} />
						</div>
					</div>
				</Section>
			)}
			<PitCall />
			<Section
				title="Four to start with"
				className="mt-12 md:mt-16"
				actions={
					<Button look="glass" size="sm" href="/races">
						All twelve
					</Button>
				}
			>
				<FamousRaces races={FAMOUS_FOUR} />
			</Section>
			{!isAuthenticated && (
				<>
					<Section title="News" className="mt-12 md:mt-16">
						<Headlines news={news} />
					</Section>
					<SignUp />
				</>
			)}
		</>
	);

	return (
		<PageShell lamps={[lamp, '225 6 0']}>
			<Suspense fallback={null}>
				<AddressWatch />
			</Suspense>
			<div data-reads-query data-reads-account>
				{sub ?
					<HomeSub key={sub} view={sub} news={news} />
				:	<>
						{isAuthenticated ?
							<PersonalHome winner={winner} season={season} last={last} next={next} over={over} news={news} plates={plates} />
						:	<PublicTop winner={winner} />}
						{everybody}
					</>
				}
			</div>
		</PageShell>
	);
}
