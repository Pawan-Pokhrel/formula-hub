'use client';

import FlagPanel from '@/components/ui/FlagPanel';
import SlotNumber from '@/components/ui/SlotNumber';
import Tabs from '@/components/ui/Tabs';
import { battlesAt, pickBattle } from '@/lib/race/fights';
import { useMedia } from '@/lib/useMedia';
import { useStored } from '@/lib/useStored';
import { goingOn } from '@/lib/race/words';
import { useEffect, useRef, useState } from 'react';
import { shareLink } from '@/lib/shareLink';
import { raceHref } from '@/lib/nav';
import { FaCloudRain, FaCompress, FaCrosshairs, FaExpand, FaEye, FaEyeSlash, FaFilm, FaKeyboard, FaListOl, FaShareAlt, FaStream } from 'react-icons/fa';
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
import FloatingTower from './FloatingTower';
import StartLights from './StartLights';
import SourceNote from '../SourceNote';
import TrackMap from './TrackMap';

const FLAG_LOOK = { Red: 'red', SC: 'sc', VSC: 'vsc', DoubleYellow: 'double_yellow', Yellow: 'yellow' };
const DEFAULTS = { tower: true, side: true, floating: false, mode: 'interval' };
const MAP_KEYS = [
	['D', 'The race in four minutes'],
	['B', 'Next battle'],
	['T', 'Show or hide the order'],
	['R', 'Show or hide the side panel'],
	['F', 'Full screen'],
	['C', 'Camera on the followed car'],
];
const SIDE_TABS = [
	{ value: 'feed', label: 'Feed' },
	{ value: 'battles', label: 'Battles' },
	{ value: 'driver', label: 'Driver' },
];
/** Off the line everybody is within a second of somebody; that is no battle yet. */
const SETTLED_SEC = 30;
const FAST = 5; // above this speed figures swap and rows jump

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
function Stage({ battle, second, fast, follow, setFollow, showBoard, insets, tools, corner, director, children }) {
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
			<div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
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
			{second === 0 && !playing && !race.resultOnly && <DirectorInvite director={director} />}
			{showBoard && director.on && !over && <DirectorCard director={director} className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-2xl" />}
			{flag && (
				// On a narrow map the pit board needs the top, so the flag goes below.
				<div className={`pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 max-lg:bottom-3 max-[1439px]:top-auto ${director.on ? 'lg:max-[1439px]:bottom-32' : 'lg:max-[1439px]:bottom-14'}`}>
					<FlagPanel flag={FLAG_LOOK[flag.type]} detail={flag.sector ? `Sector ${flag.sector}` : null} className="min-w-56 shadow-[0_14px_40px_rgba(0,0,0,0.7)] max-lg:w-full" />
				</div>
			)}
			<div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-end justify-between gap-3">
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
	const [look, setLook] = useStored('fh-replay', DEFAULTS);
	const [openTab, setSide] = useState(null);
	const side = openTab ?? (desktop ? 'feed' : 'order');
	const [follow, setFollow] = useState(false);
	const director = useDirector({ setFollow });
	useDirectorLink(director.start);
	const [help, setHelp] = useState(false);
	const [full, setFull] = useState(false);
	const stage = useRef(null);
	const board = race.board(second);
	const trains = second < SETTLED_SEC ? [] : battlesAt(race, second);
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
	const panel = { feed: <Feed count={known} open={open} />, battles: <Battles second={second} trains={trains} settling={second < SETTLED_SEC} />, driver: <DriverPanel second={second} /> };

	if (!desktop && !sideways) {
		const items = [{ value: 'order', label: 'Order' }, ...SIDE_TABS];
		return (
			<div className="flex flex-1 flex-col pb-36">
				<div className="sticky top-[69px] z-10 h-[37dvh] min-h-64 border-b border-white/12">
					<Stage battle={battle} second={second} fast={fast} follow={follow} setFollow={setFollow} director={director} insets={{ top: 62, right: 34, bottom: second === 0 ? 96 : 50, left: 34 }}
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

	const docked = look.tower && !look.floating;
	const sideOpen = look.side && !sideways;
	return (
		<div ref={stage} data-sideways={sideways || undefined} className={`flex flex-col bg-black ${sideways ? 'h-dvh' : full ? 'h-screen' : 'replay-height'}`}>
			<div className="flex min-h-0 flex-1">
				{docked && (
					<aside aria-label="Order" className={`flex shrink-0 flex-col border-r border-white/12 bg-[#0b0b0e] ${sideways ? 'w-52' : 'w-[264px] xl:w-[284px]'}`}>
						<TowerHead mode={mode} onMode={(value) => set({ mode: value })} onFloat={() => set({ floating: true })} onHide={() => set({ tower: false })} compact={sideways}>
							{lapLine}
						</TowerHead>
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
						insets={sideways ? { top: 26, right: 40, bottom: 26, left: 40 } : { top: narrow ? 84 : 60, right: 44, bottom: director.on || second === 0 ? 128 : narrow || race.estimated ? 108 : 60, left: 44 }}
						tools={
							<>
								{!look.tower && <Tool label="Show the order" onClick={() => set({ tower: true })}><FaListOl aria-hidden /></Tool>}
								{!look.side && !sideways && <Tool label="Show the side panel" onClick={() => set({ side: true })}><FaStream aria-hidden /></Tool>}
							</>
						}
					>
						{look.tower && look.floating && (
							<FloatingTower onDock={() => set({ floating: false })} onHide={() => set({ tower: false })} head={lapLine} modes={<TowerModes mode={mode} onMode={(value) => set({ mode: value })} />}>
								{tower()}
							</FloatingTower>
						)}
					</Stage>
				</div>
				{sideOpen && roomy && (
					<aside aria-label="Feed" className="flex w-[340px] shrink-0 flex-col border-l border-white/12 bg-[#0b0b0e]">
						<h2 className="px-4 pt-4 pb-1 text-lg font-bold">Feed</h2>
						<div className="min-h-0 flex-1">{panel.feed}</div>
					</aside>
				)}
				{sideOpen && (
					<aside aria-label="Details" className="flex w-[320px] shrink-0 flex-col border-l border-white/12 bg-[#0b0b0e] min-[1800px]:w-[360px]">
						<div className="px-3 pt-3">
							<Tabs label="Details" size="sm" items={roomy ? SIDE_TABS.slice(1) : SIDE_TABS} value={roomy && side === 'feed' ? 'driver' : side} onChange={setSide} panel="race-panel" className="stretch-tabs" />
						</div>
						<div id="race-panel" role="tabpanel" className="min-h-0 flex-1">{panel[roomy && side === 'feed' ? 'driver' : side]}</div>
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

function TowerHead({ children, mode, onMode, onFloat, onHide, compact }) {
	return (
		<div className="shrink-0 space-y-2 border-b border-white/12 px-3 pt-2.5 pb-2.5">
			<div className="flex items-center justify-between gap-2">
				{children}
				{!compact && (
					<span className="flex text-[13px] font-semibold text-text-2">
						<button type="button" onClick={onFloat} title="Let the order float over the map, to put it where you like" className="h-8 rounded-lg px-2 hover:bg-white/10 hover:text-white">Float</button>
						<button type="button" onClick={onHide} title="Hide the order (T)" className="h-8 rounded-lg px-2 hover:bg-white/10 hover:text-white">Hide</button>
					</span>
				)}
			</div>
			{!compact && <TowerModes mode={mode} onMode={onMode} />}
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
