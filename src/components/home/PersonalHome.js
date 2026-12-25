'use client';

import Link from '@/components/common/IntentLink';
import DriverCard from '@/components/drivers/DriverCard';
import Favourites from '@/components/profile/Favourites';
import SessionGuard, { useAsk } from '@/components/profile/SessionGuard';
import { useFavourites } from '@/components/profile/useFavourites';
import NextRace from '@/components/races/NextRace';
import TeamCard from '@/components/teams/TeamCard';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { Empty, Failed, Slot, Slots } from '@/components/ui/State';
import { getHistory } from '@/lib/api/historyApi';
import { teamVars } from '@/lib/color';
import { comparisonHref } from '@/lib/compare/compare';
import { BLOCKS, favouriteSpans, placeBlocks } from '@/lib/home/layout';
import { raceHref } from '@/lib/nav';
import { clockTime } from '@/lib/race/names';
import { CURRENT_SEASON } from '@/lib/teams';
import { timeAgo } from '@/lib/timeAgo';
import { useLastRace } from '@/lib/useLastRace';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect, useState } from 'react';
import { FaArrowDown, FaArrowRight, FaArrowUp, FaEye, FaEyeSlash, FaExchangeAlt, FaPen, FaPlus, FaSlidersH } from 'react-icons/fa';
import LastRace from './LastRace';
import LastSession from './LastSession';
import { Headlines } from './News';
import TitleFight from './TitleFight';
import WinnerPlate from './WinnerPlate';
import { useLayout } from './useLayout';

/** The race weekend while there is one; otherwise who won, and what comes next. */
function SeasonNow({ winner, next, over }) {
	if (!next) {
		return (
			<div className="space-y-4">
				{winner && <WinnerPlate who={winner} />}
				<p className="text-[15px] text-text-2">
					{over && `The ${over.year} season is over. `}The first race of the next one appears here as soon as its date is published.
				</p>
			</div>
		);
	}
	return (
		<div className="grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
			<NextRace next={next} />
			{next.last ? <LastSession next={next} /> : winner && <WinnerPlate who={winner} />}
		</div>
	);
}

function YourFavourites({ favourites, change, retry, saving, plates }) {
	const [editing, setEditing] = useState(false);
	const { status, drivers, teams, error } = favourites;
	const people = drivers.map((code) => plates.drivers.find((driver) => driver.code === code)).filter(Boolean);
	const garages = teams.map((name) => plates.teams.find((team) => team.name === name)).filter(Boolean);
	const spans = favouriteSpans(people.length, garages.length);
	const pair = people.filter((driver) => driver.slug).slice(0, 2);
	const edit = (
		<Button look="glass" size="sm" onClick={() => setEditing(true)}>
			<FaPen aria-hidden className="text-[11px]" /> Edit
		</Button>
	);
	let body;
	if (status === 'failed') body = <Failed what="your favourites" error={error} onRetry={retry} />;
	else if (status === 'loading') {
		body = (
			<Slots label="Loading your favourites" className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3">
				{[0, 1, 2].map((at) => (
					<Slot key={at} className="h-[250px] rounded-3xl sm:h-[320px]" />
				))}
			</Slots>
		);
	} else if (!people.length && !garages.length) {
		body = (
			<Empty title="Who do you follow?" action={<Button look="red" onClick={() => setEditing(true)}>Choose favourites</Button>}>
				Their cards appear here, and the chart below shows them in colour.
			</Empty>
		);
	} else {
		body = (
			<ul
				className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
				style={{ '--columns': spans.columns, '--driver': spans.driver, '--team': spans.team, '--more': spans.more }}
			>
				{people.map((driver) => (
					<li key={driver.code} className="lg:[grid-column:span_var(--driver)]">
						<DriverCard driver={driver} as="h3" />
					</li>
				))}
				{/* On a phone it fills the place beside an odd card, on a wide screen the rest of a short row. */}
				<li className={`${people.length % 2 ? '' : 'max-lg:hidden'} ${spans.more ? 'lg:order-last lg:[grid-column:span_var(--more)]' : 'lg:hidden'}`}>
					<button type="button" onClick={() => setEditing(true)} className="press grid h-full min-h-40 w-full place-content-center justify-items-center gap-3 rounded-[24px] border border-dashed border-white/30 bg-white/4 p-4 text-[15px] font-semibold text-white/90 transition-colors hover:border-white/70 hover:bg-white/8">
						<FaPlus aria-hidden className="text-xl" /> Add a favourite
					</button>
				</li>
				{garages.map((team) => (
					<li key={team.slug} className="col-span-2 self-stretch lg:[grid-column:span_var(--team)] [&_.surface]:!h-full [&_.surface]:min-h-[312px]">
						<TeamCard team={team} />
					</li>
				))}
			</ul>
		);
	}
	return (
		<>
			<Heading
				title="Your favourites"
				actions={
					status === 'ready' && (people.length > 0 || garages.length > 0) && (
						<>
							{pair.length === 2 && (
								<Button look="quiet" size="sm" href={comparisonHref({ year: CURRENT_SEASON, a: pair[0].code, b: pair[1].code })}>
									<FaExchangeAlt aria-hidden className="text-xs" /> Compare {pair[0].code} and {pair[1].code}
								</Button>
							)}
							{edit}
						</>
					)
				}
			/>
			{body}
			<Dialog open={editing} onClose={() => setEditing(false)} title="Your favourites" wide>
				<Favourites favourites={favourites} onChange={change} onRetry={retry} />
				<div className="mt-6 flex items-center justify-end gap-4">
					<span role="status" className="text-sm text-text-2">
						{saving ? 'Saving…' : ''}
					</span>
					<Button look="red" onClick={() => setEditing(false)}>
						Done
					</Button>
				</div>
			</Dialog>
		</>
	);
}

const KINDS = { Comparison: 'Comparison', Prediction: 'Forecast', Simulation: 'Replay', Strategy: 'Strategy' };

/** The last three different things you opened. */
function Continue() {
	const ask = useAsk();
	const [last] = useLastRace();
	const lastReplay = raceHref(last.year, last.round, 'replay');
	/** The race this device had open last goes on where it stopped. */
	const goesOn = (item) => item.reference_url === lastReplay && last.second > 0;
	const [items, setItems] = useState(null);
	const [error, setError] = useState(null);
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let gone = false;
		ask(() => getHistory(null, 25)).then(
			(list) => !gone && setItems(list.filter((item, at) => item.reference_url && list.findIndex((other) => other.reference_url === item.reference_url) === at).slice(0, 3)),
			(reason) => !gone && setError(reason)
		);
		return () => {
			gone = true;
		};
	}, [ask, attempt]);
	if (error) {
		return (
			<Failed
				what="what you opened last"
				error={error}
				onRetry={() => {
					setError(null);
					setAttempt((n) => n + 1);
				}}
			/>
		);
	}
	if (!items) {
		return (
			<Slots label="Loading what you opened last" className="space-y-3">
				{[0, 1, 2].map((at) => (
					<Slot key={at} className="h-[84px] rounded-2xl" />
				))}
			</Slots>
		);
	}
	if (!items.length) {
		return (
			<Empty title="Nothing opened yet" action={<Button look="red" href="/races">Choose a race</Button>} className="h-full content-center">
				Your last three races, comparisons and forecasts wait here.
			</Empty>
		);
	}
	return (
		<div className="panel flex h-full flex-col p-5 md:p-6">
			<ul className="flex-1 space-y-2.5">
				{items.map((item) => (
					<li key={item.id}>
						<Link href={goesOn(item) ? `${item.reference_url}?t=${last.second}` : item.reference_url} style={teamVars(item.color_hex)} className="group standing flex min-h-[78px] items-center gap-4 rounded-2xl border border-white/12 px-5 py-3 transition-ui hover:border-white/50">
							<span className="min-w-0 flex-1">
								<span className="block text-[13px] text-white/90">
									{KINDS[item.activity_type] ?? item.activity_type}, {timeAgo(item.created_at)}
								</span>
								<span className="block truncate text-base font-bold">{item.title}</span>
								<span className="block truncate text-[13px] text-white/90">{goesOn(item) ? `Go on from ${clockTime(last.second)}` : item.subtitle}</span>
							</span>
							<FaArrowRight aria-hidden className="shrink-0 text-sm text-white/80" />
						</Link>
					</li>
				))}
			</ul>
			<div className="mt-5 flex flex-wrap gap-2">
				<Button look="glass" size="sm" href="/?view=activity">
					All activity
				</Button>
				<Button look="quiet" size="sm" href="/?view=replays">
					Your races
				</Button>
			</div>
		</div>
	);
}

function Heading({ title, actions }) {
	return (
		<div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-3">
			<h2 className="text-xl font-bold tracking-[-0.01em] md:text-2xl">{title}</h2>
			{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
		</div>
	);
}

/** Hide, show and move the blocks, with the mouse or the keyboard. */
function Arrange({ layout, onMove, onToggle, onReset }) {
	const [said, setSaid] = useState('');
	const round = 'grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/85 hover:bg-white/12 hover:text-white aria-disabled:opacity-30';
	return (
		<>
			<p className="mb-4 text-[15px] text-text-2">Your order is kept with your account.</p>
			<ol className="space-y-2">
				{layout.order.map((id, at) => {
					const { title, note } = BLOCKS.find((block) => block.id === id);
					const hidden = layout.hidden.includes(id);
					// Not `disabled`: the focus would be lost when a block arrives at the end.
					const move = (step) => {
						if (!layout.order[at + step]) return;
						onMove(id, step);
						setSaid(`${title} is now number ${at + step + 1} of ${layout.order.length}.`);
					};
					return (
						<li key={id} className={`panel-inset flex items-center gap-1 py-1.5 pr-1.5 pl-4 ${hidden ? 'text-white/65' : ''}`}>
							<span className="min-w-0 flex-1">
								<span className="block text-[15px] font-semibold">{title}</span>
								<span className="block text-[13px] text-text-2">{hidden ? 'Hidden' : note}</span>
							</span>
							<button type="button" className={round} aria-disabled={at === 0 || undefined} onClick={() => move(-1)} aria-label={`Move ${title} up`}>
								<FaArrowUp aria-hidden />
							</button>
							<button type="button" className={round} aria-disabled={at === layout.order.length - 1 || undefined} onClick={() => move(1)} aria-label={`Move ${title} down`}>
								<FaArrowDown aria-hidden />
							</button>
							<button type="button" className={round} onClick={() => onToggle(id)} aria-pressed={!hidden} aria-label={`Show ${title}`}>
								{hidden ? <FaEyeSlash aria-hidden /> : <FaEye aria-hidden />}
							</button>
						</li>
					);
				})}
			</ol>
			<p role="status" className="sr-only">
				{said}
			</p>
			<div className="mt-5">
				<Button look="quiet" size="sm" onClick={onReset}>
					Back to the usual order
				</Button>
			</div>
		</>
	);
}

const SPANS = { 2: 'lg:col-span-2', 3: 'lg:col-span-3', 4: 'lg:col-span-4', 6: 'lg:col-span-6' };

function Blocks({ user, winner, season, last, next, over, news, plates }) {
	const { favourites, change, retry, saving } = useFavourites();
	const { layout, move, toggle, reset } = useLayout();
	const [arranging, setArranging] = useState(false);
	const content = {
		season: () => <SeasonNow winner={winner} next={next} over={over} />,
		favourites: () => <YourFavourites favourites={favourites} change={change} retry={retry} saving={saving} plates={plates} />,
		points: () => (
			<Titled title={over ? `How ${over.year} was won` : 'The title fight'}>
				<TitleFight season={season} favourites={favourites} height={420} />
			</Titled>
		),
		'last-race': () => (
			<Titled title="Last race">
				<LastRace last={last} />
			</Titled>
		),
		continue: () => (
			<Titled title="Continue">
				<Continue />
			</Titled>
		),
		news: () => (
			<Titled title="News">
				<Headlines news={news} />
			</Titled>
		),
	};
	const placed = placeBlocks(layout);
	return (
		<>
			<header className="mb-6 flex flex-wrap items-end justify-between gap-5">
				<h1 className="text-[28px] leading-[1.08] font-bold tracking-[-0.02em] md:text-4xl min-[1800px]:text-[44px]">Welcome back, {(user.fullName || user.username || 'racer').split(' ')[0]}</h1>
				<div className="flex flex-wrap gap-2.5">
					<Button look="red" href="/races">
						Choose a race
					</Button>
					<Button onClick={() => setArranging(true)}>
						<FaSlidersH aria-hidden /> Arrange page
					</Button>
				</div>
			</header>
			{placed.length === 0 && (
				<Empty title="Every block is hidden" action={<Button look="red" onClick={() => setArranging(true)}>Arrange page</Button>}>
					Show the ones you want again.
				</Empty>
			)}
			<div className="grid gap-x-5 gap-y-10 lg:grid-cols-6">
				{placed.map(({ id, span }) => (
					<section key={id} aria-label={BLOCKS.find((block) => block.id === id).title} className={`flex min-w-0 flex-col ${SPANS[span]}`}>
						{content[id]()}
					</section>
				))}
			</div>
			<Dialog open={arranging} onClose={() => setArranging(false)} title="Arrange page">
				<Arrange layout={layout} onMove={move} onToggle={toggle} onReset={reset} />
			</Dialog>
		</>
	);
}

function Titled({ title, children }) {
	return (
		<>
			<Heading title={title} />
			<div className="min-h-0 flex-1">{children}</div>
		</>
	);
}

/** The top of Home for the person who is signed in. */
export default function PersonalHome(props) {
	const { user } = useAuth();
	if (!user) return null;
	return (
		<SessionGuard user={user}>
			<Blocks user={user} {...props} />
		</SessionGuard>
	);
}
