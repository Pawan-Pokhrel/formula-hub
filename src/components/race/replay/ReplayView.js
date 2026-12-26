'use client';

import FlagPanel from '@/components/ui/FlagPanel';
import SlotNumber from '@/components/ui/SlotNumber';
import Tabs from '@/components/ui/Tabs';
import { battlesAt, isPack, pickBattle } from '@/lib/race/fights';
import { useMedia } from '@/lib/useMedia';
import { useStored } from '@/lib/useStored';
import { goingOn } from '@/lib/race/words';
import { useEffect, useRef, useState } from 'react';
import { shareLink } from '@/lib/shareLink';
import { raceHref } from '@/lib/nav';
import { FaCloudRain, FaCompress, FaCrosshairs, FaExpand, FaEye, FaEyeSlash, FaFilm, FaKeyboard, FaListOl, FaShareAlt, FaStream, FaUser, FaUserFriends } from 'react-icons/fa';
import KeyHelp from '../KeyHelp';
import PitBoard from '../PitBoard';
import Player, { LapBox } from '../Player';
import { useClock, useRace, useSecond } from '../RaceProvider';
import RaceTower, { TowerModes } from '../RaceTower';
import { useRaceKeys } from '../useRaceKeys';
import Battles from './Battles';
import { DirectorButton, DirectorCard, DirectorInvite, useDirector, useDirectorLink } from './Director';
import DriverPanel from './DriverPanel';
import Feed from './Feed';
import Finish from './Finish';
import FloatingCard, { BELOW_BUTTONS, CardButtons, RIGHT, coverOf, standsAt } from './FloatingCard';
import NewsFlash from './NewsFlash';
import StartLights from './StartLights';
import SourceNote from '../SourceNote';
import TrackMap from './TrackMap';

const FLAG_LOOK = { Red: 'red', SC: 'sc', VSC: 'vsc', DoubleYellow: 'double_yellow', Yellow: 'yellow' };
// The track is the page: the order floats on it and the side panel waits behind its buttons.
const DEFAULTS = { tower: true, towerSmall: false, towerFloats: true, side: false, sideFloats: true, mode: 'interval' };
const TOWER = { store: 'fh-order-place', start: { x: 12, y: 12 }, width: 264 };
const SIDE = { store: 'fh-side-place', start: { x: RIGHT, y: BELOW_BUTTONS }, width: 330 };
const MAP_KEYS = [
	['D', 'The race in four minutes'],
	['B', 'Next battle'],
	['T', 'Show or hide the order'],
	['R', 'Show or hide the side panel'],
	['F', 'Full screen'],
	['C', 'Camera on the followed car'],
];
const SIDE_TABS = [
	{ value: 'feed', label: 'Feed', Icon: FaStream },
	{ value: 'battles', label: 'Battles', Icon: FaUserFriends },
	{ value: 'driver', label: 'Driver', Icon: FaUser },
];
const FAST = 5; // above this speed figures swap and rows jump

/** The room a floating card takes from the map at the side it is set to, 12 for the left. */
const room = (open, at, { width }, x) => (open && at.x === x ? coverOf(width) : 0);

function Tool({ label, on, onClick, children, className = '' }) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-label={label}
			title={label}
			aria-pressed={on}
			className={`press grid h-11 w-11 place-items-center rounded-full border transition-colors ${on ? 'border-white bg-white text-black' : 'border-white/20 bg-black/55 text-white/80 hover:border-white/45 hover:text-white'} ${className}`}
		>
			{children}
		</button>
	);
}

function Weather({ now, hide, all = false }) {
	if (!now) return null;
	const facts = [
		['Track', now.track, '°C'],
		['Air', now.air, '°C'],
		['Wind', now.wind, ' m/s'],
		['Humidity', now.humidity, '%'],
	];
	return (
		<dl className={`flex flex-wrap gap-1.5 text-[13px] ${hide ? 'invisible' : ''}`}>
			{now.rain && (
				<div className="flex h-7 items-center gap-1.5 rounded-full border border-sky-300/50 bg-sky-500/25 px-3 font-semibold">
					<FaCloudRain aria-hidden /> <dt className="sr-only">Weather</dt>
					<dd>Rain</dd>
				</div>
			)}
			{facts
				.filter(([, value]) => value !== null && value !== undefined)
				.map(([label, value, unit], i) => (
					<div key={label} className={`flex h-7 items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 ${i > 1 && !all ? 'max-xl:hidden' : ''}`}>
						<dt className="text-text-2">{label}</dt>
						<dd className="font-semibold tabular-nums">
							{Math.round(value)}
							{unit}
						</dd>
					</div>
				))}
		</dl>
	);
}

/** The map with everything that lies on it. */
function Stage({ battle, second, fast, follow, setFollow, showBoard, insets, cover = { left: 0, right: 0, board: 0 }, onNews, tools, corner, director, children }) {
	const { race, car, chosen, year, round } = useRace();
	const playing = useClock((now) => now.playing);
	const share = () => shareLink(raceHref(year, round, 'replay', { t: second, drivers: chosen.join(',') }), `${race.name} ${year}`);
	const [closed, setClosed] = useState(false);
	const over = second >= race.end;
	if (!over && closed) setClosed(false);
	const [flag] = race.flagsAt(second);
	const leader = race.board(second)?.[0];
	const light = race.drivers[car ?? leader?.id]?.color;
	return (
		<div className="map-stage relative h-full min-h-0 overflow-hidden bg-[#060608]">
			<div aria-hidden className="map-light absolute inset-0" style={{ backgroundColor: light }} />
			<div aria-hidden className="map-grid absolute inset-0" />
			<p aria-hidden className="map-ghost pointer-events-none absolute inset-0 grid place-items-center font-hero font-black italic select-none">{race.lapAt(second)}</p>
			<TrackMap battle={battle} follow={follow && Boolean(car)} insets={insets} />
			<StartLights />
			<div className="pointer-events-none absolute top-3 right-3 flex items-start justify-between gap-3" style={{ left: 12 + cover.board }}>
				{showBoard ? <PitBoard race={race} car={car} second={second} fast={fast} /> : corner}
				<div className="pointer-events-auto flex gap-2">
					{car && (
						<Tool label="Camera on this car" on={follow} onClick={() => setFollow(!follow)}><FaCrosshairs aria-hidden /></Tool>
					)}
					{!showBoard && !race.resultOnly && (
						<Tool label="The race in four minutes" on={director.on} onClick={director.on ? director.stop : director.start} className={director.on ? '' : 'border-gold/60! text-gold!'}><FaFilm aria-hidden /></Tool>
					)}
					<Tool label="Share this moment" onClick={share}><FaShareAlt aria-hidden /></Tool>
					{tools}
				</div>
			</div>
			{onNews && !fast && !director.on && !over && (
				<div className="pointer-events-none absolute top-[68px] right-3 flex w-[300px] justify-end">
					<NewsFlash second={second} onOpen={onNews} />
				</div>
			)}
			{second === 0 && !playing && !race.resultOnly && <DirectorInvite director={director} />}
			{showBoard && director.on && !over && <div className="pointer-events-none absolute bottom-3 z-10 flex justify-center *:pointer-events-auto" style={{ left: 12 + cover.left, right: 12 + cover.right }}><DirectorCard director={director} className="w-full max-w-2xl" /></div>}
			{flag && (
				// On a narrow map the pit board needs the top, so the flag goes below.
				<div className={`pointer-events-none absolute top-3 flex justify-center px-3 max-lg:bottom-3 max-[1439px]:top-auto ${director.on ? 'lg:max-[1439px]:bottom-32' : 'lg:max-[1439px]:bottom-14'}`} style={{ left: cover.left, right: cover.right }}>
					<FlagPanel flag={FLAG_LOOK[flag.type]} detail={flag.sector ? `Sector ${flag.sector}` : null} className="min-w-56 shadow-[0_14px_40px_rgba(0,0,0,0.7)] max-lg:w-full" />
				</div>
			)}
			<div className="pointer-events-none absolute bottom-3 flex items-end justify-between gap-3" style={{ left: 12 + cover.left, right: 12 + cover.right }}>
				<Weather now={race.weatherAt(second)} hide={(!showBoard && (Boolean(flag) || second === 0)) || (showBoard && director.on)} />
				{showBoard && <SourceNote className="ml-auto max-w-lg text-pretty max-lg:hidden" />}
			</div>
			{children}
			{over && !closed && <Finish onClose={() => setClosed(true)} />}
		</div>
	);
}

export default function ReplayView() {
	const { race, clock, car, choose, picked, setPicked, showResults, setShowResults } = useRace();
	const second = useSecond();
	const fast = useClock((now) => now.speed > FAST && now.playing);
	const seeks = useClock((now) => now.seeks);
	const desktop = useMedia('(min-width: 1024px)');
	const roomy = useMedia('(min-width: 1800px)');
	const narrow = useMedia('(max-width: 1439px)');
	const sideways = useMedia('(max-width: 1023px) and (max-height: 520px) and (orientation: landscape)');
	const [look, setLook] = useStored('fh-replay-look', DEFAULTS);
	const [towerAt] = useStored(TOWER.store, TOWER.start);
	const [sideLeft] = useStored(SIDE.store, SIDE.start);
	const [openTab, setSide] = useState(null);
	// A turned tablet comes back from the phone's "Order", which is no tab here.
	const side = desktop && openTab === 'order' ? 'feed' : (openTab ?? (desktop ? 'feed' : 'order'));
	const [follow, setFollow] = useState(false);
	const director = useDirector({ setFollow });
	useDirectorLink(director.start);
	const [help, setHelp] = useState(false);
	const [full, setFull] = useState(false);
	const stage = useRef(null);
	const board = race.board(second);
	const trains = battlesAt(race, second);
	const battle = pickBattle(trains, picked, car);
	const battleAt = battle ? trains.indexOf(battle) : -1;
	const { mode } = look;
	const set = (change) => setLook((now) => ({ ...now, ...change }));

	const nextBattle = (way) => {
		if (!trains.length) return;
		const next = trains[(battleAt + way + trains.length) % trains.length];
		setPicked(next.drivers);
		if (car && !next.drivers.includes(car)) choose(null);
	};
	const toggleFull = () => {
		if (document.fullscreenElement) document.exitFullscreen();
		else stage.current?.requestFullscreen?.().catch(() => {});
	};
	useEffect(() => {
		const changed = () => setFull(Boolean(document.fullscreenElement));
		document.addEventListener('fullscreenchange', changed);
		return () => document.removeEventListener('fullscreenchange', changed);
	}, []);
	useRaceKeys({
		...(!race.resultOnly && { d: director.on ? director.stop : director.start }),
		...(director.on && { n: () => director.go(1), p: () => director.go(-1) }),
		b: () => nextBattle(1),
		t: () => set({ tower: !look.tower }),
		r: () => set({ side: !look.side }),
		f: toggleFull,
		c: () => setFollow((now) => !now),
		'?': () => setHelp(true),
	});

	const tower = (large = false) =>
		board && (
			<RaceTower
				race={race}
				board={board}
				second={second}
				mode={mode}
				car={car}
				onChoose={(id) => {
					choose(id);
					if (roomy && id !== car) setSide('driver');
				}}
				battle={battle}
				battleAt={battleAt}
				battles={trains.length}
				onBattle={nextBattle}
				fast={fast}
				jump={seeks}
				large={large}
			/>
		);
	const lapLine = (
		<p className="flex items-baseline gap-1.5 text-[15px] font-semibold text-text-2">
			{second === 0 ?
				<span className="text-xl font-extrabold text-white">Grid</span>
			: second >= race.end ?
				<span className="text-xl font-extrabold text-white">Finish</span>
			:	<>
					Lap <SlotNumber still={fast} className="text-2xl leading-none font-extrabold text-white">{race.lapAt(second)}</SlotNumber> of {race.totalLaps}
				</>
			}
		</p>
	);
	const spoiler = (
		<button
			type="button"
			aria-pressed={showResults}
			onClick={() => setShowResults(!showResults)}
			title="Key moments and flags still to come on the line below"
			className="press inline-flex h-10 items-center gap-2 rounded-full border border-white/20 bg-white/8 px-3.5 text-[13px] font-semibold whitespace-nowrap text-white/85 hover:border-white/40 hover:text-white max-lg:w-10 max-lg:justify-center max-lg:px-0"
		>
			{showResults ? <FaEye aria-hidden /> : <FaEyeSlash aria-hidden />}
			<span className="max-lg:sr-only">{showResults ? 'Hide what’s coming' : 'Show what’s coming'}</span>
		</button>
	);
	const known = race.eventsBy(second);
	// As text, so the feed is drawn again only when it changes.
	const open = race.events.slice(0, known).filter((event) => goingOn(event, second)).map((event) => `${event.kind}-${event.t}-${event.car}`).join(' ');
	const panel = { feed: <Feed count={known} open={open} />, battles: <Battles second={second} trains={trains} settling={isPack(race, second)} />, driver: <DriverPanel second={second} /> };

	if (!desktop && !sideways) {
		const items = [{ value: 'order', label: 'Order' }, ...SIDE_TABS];
		return (
			<div className="flex flex-1 flex-col pb-36">
				<div className="sticky top-[69px] z-10 h-[37dvh] min-h-64 border-b border-white/12">
					<Stage battle={battle} second={second} fast={fast} follow={follow} setFollow={setFollow} director={director} insets={{ top: 76, right: 34, bottom: second === 0 ? 96 : 50, left: 34 }}
						corner={
							<div className="space-y-2">
								<LapBox id="map-lap" className="pointer-events-auto h-11 rounded-full border border-white/20 bg-black/60 pr-4 pl-4 backdrop-blur-xs" />
								{car && <PitBoard race={race} car={car} second={second} fast={fast} small />}
							</div>
						}
					/>
				</div>
				{director.on && second < race.end && <DirectorCard director={director} className="mx-3 mt-3" />}
				<PhoneTabs items={items} value={side} onChange={setSide} />
				<SourceNote className="mx-3 mb-3" />
				<div id="race-panel" role="tabpanel" className="px-1">
					{side === 'order' ?
						<div className="space-y-2 px-3">
							<TowerModes mode={mode} onMode={(value) => set({ mode: value })} large />
							{tower(true)}
							<div className="pt-3 pb-2"><Weather now={race.weatherAt(second)} all /></div>
						</div>
					:	panel[side]}
				</div>
				<Player className="fixed inset-x-0 bottom-0 z-30 pb-[max(8px,env(safe-area-inset-bottom))]!">{spoiler}</Player>
			</div>
		);
	}

	// On a phone on its side there is no room to float anything.
	const docked = look.tower && (sideways || !look.towerFloats);
	const floats = look.tower && !docked;
	const sideOpen = look.side && !sideways;
	const sideDocked = sideOpen && !look.sideFloats;
	const sideFloats = sideOpen && look.sideFloats;
	const edgeOf = (open, { x }) => (open && (x === 12 || x === RIGHT) ? x : null);
	const towerEdge = edgeOf(floats, towerAt);
	const sideAt = standsAt(sideLeft, towerEdge);
	const cover = {
		left: Math.max(room(floats && !look.towerSmall, towerAt, TOWER, 12), room(sideFloats, sideAt, SIDE, 12)),
		right: Math.max(room(floats && !look.towerSmall, towerAt, TOWER, RIGHT), room(sideFloats, sideAt, SIDE, RIGHT)),
		board: Math.max(floats && towerAt.x <= TOWER.start.x && (!look.towerSmall || towerAt.y < 90) ? coverOf(TOWER.width) : 0, room(sideFloats, sideAt, SIDE, 12)),
	};
	const towerButtons = (
		<CardButtons name="order" small={look.towerSmall && floats} onSmall={floats ? () => set({ towerSmall: !look.towerSmall }) : null} floating={floats} onFloating={() => set({ towerFloats: !look.towerFloats, towerSmall: false })} onHide={() => set({ tower: false })} />
	);
	const sideButtons = <CardButtons name="side panel" floating={look.sideFloats} onFloating={() => set({ sideFloats: !look.sideFloats })} onHide={() => set({ side: false })} />;
	const twoColumns = roomy && sideDocked;
	const shownTab = twoColumns && side === 'feed' ? 'driver' : side;
	const openSide = (tab) => {
		if (look.side && shownTab === tab) return set({ side: false });
		setSide(tab);
		return set({ side: true });
	};
	const modes = <TowerModes mode={mode} onMode={(value) => set({ mode: value })} />;
	const edges = sideways ? { top: 26, right: 40, bottom: 26, left: 40 } : { top: 98, right: 48, bottom: director.on || second === 0 ? 128 : narrow || race.estimated ? 92 : 58, left: 48 };
	return (
		<div ref={stage} data-sideways={sideways || undefined} className={`flex flex-col bg-black ${sideways ? 'h-dvh' : full ? 'h-screen' : 'replay-height'}`}>
			<div className="flex min-h-0 flex-1">
				{docked && (
					<aside aria-label="Order" className={`flex shrink-0 flex-col border-r border-white/12 bg-[#0b0b0e] ${sideways ? 'w-52' : 'w-[264px] xl:w-[284px]'}`}>
						<div className="shrink-0 space-y-2 border-b border-white/12 px-3 pt-2.5 pb-2.5">
							<div className="flex items-center justify-between gap-2">
								{lapLine}
								{!sideways && towerButtons}
							</div>
							{!sideways && modes}
						</div>
						<div className="min-h-0 flex-1">{tower()}</div>
					</aside>
				)}
				<div className="min-w-0 flex-1">
					<Stage
						battle={battle}
						second={second}
						fast={fast}
						follow={follow}
						setFollow={setFollow}
						showBoard
						director={director}
						insets={{ ...edges, left: edges.left + cover.left, right: edges.right + cover.right }}
						cover={cover}
						onNews={!look.side && !sideways ? () => openSide('feed') : null}
						tools={
							<>
								{!look.tower && <Tool label="Show the order" onClick={() => set({ tower: true })}><FaListOl aria-hidden /></Tool>}
								{!sideways &&
									SIDE_TABS.map(({ value, label, Icon }) => (
										<Tool key={value} label={label} on={look.side && shownTab === value} onClick={() => openSide(value)}><Icon aria-hidden /></Tool>
									))}
							</>
						}
					>
						{floats && (
							<FloatingCard
								{...TOWER}
								label="Order"
								taken={edgeOf(sideFloats, sideAt)}
								name="order"
								small={look.towerSmall}
								head={
									<>
										<div className="flex items-center justify-between gap-2">
											{lapLine}
											{towerButtons}
										</div>
										{!look.towerSmall && modes}
									</>
								}
							>
								{tower()}
							</FloatingCard>
						)}
						{sideFloats && (
							<FloatingCard
								{...SIDE}
								label="Details"
								taken={towerEdge}
								name="side panel"
								head={
									<div className="flex items-center gap-2">
										<Tabs label="Details" size="sm" items={SIDE_TABS} value={side} onChange={setSide} panel="race-panel" className="stretch-tabs min-w-0 flex-1" />
										{sideButtons}
									</div>
								}
							>
								<div id="race-panel" role="tabpanel" className="h-full">{panel[side]}</div>
							</FloatingCard>
						)}
					</Stage>
				</div>
				{twoColumns && (
					<aside aria-label="Feed" className="flex w-[340px] shrink-0 flex-col border-l border-white/12 bg-[#0b0b0e]">
						<h2 className="px-4 pt-4 pb-1 text-lg font-bold">Feed</h2>
						<div className="min-h-0 flex-1">{panel.feed}</div>
					</aside>
				)}
				{sideDocked && (
					<aside aria-label="Details" className="flex w-[320px] shrink-0 flex-col border-l border-white/12 bg-[#0b0b0e] min-[1800px]:w-[360px]">
						<div className="flex items-center gap-2 px-3 pt-3">
							<Tabs label="Details" size="sm" items={roomy ? SIDE_TABS.slice(1) : SIDE_TABS} value={shownTab} onChange={setSide} panel="race-panel" className="stretch-tabs min-w-0 flex-1" />
							{sideButtons}
						</div>
						<div id="race-panel" role="tabpanel" className="min-h-0 flex-1">{panel[shownTab]}</div>
					</aside>
				)}
			</div>
			<Player>
				{!race.resultOnly && <DirectorButton director={director} />}
				{spoiler}
				<Tool label="Keyboard shortcuts" onClick={() => setHelp(true)} className="max-xl:hidden"><FaKeyboard aria-hidden /></Tool>
				<Tool label={full ? 'Leave full screen' : 'Full screen'} onClick={toggleFull}>{full ? <FaCompress aria-hidden /> : <FaExpand aria-hidden />}</Tool>
			</Player>
			<KeyHelp open={help} onClose={() => setHelp(false)} more={MAP_KEYS} />
		</div>
	);
}

function PhoneTabs({ items, value, onChange }) {
	return (
		<div className="px-3 py-3">
			<Tabs label="Race details" size="md" items={items} value={value} onChange={onChange} panel="race-panel" className="stretch-tabs" />
		</div>
	);
}
