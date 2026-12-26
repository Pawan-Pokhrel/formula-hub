'use client';

import { carsIn, directRace, happened } from '@/lib/race/director';
import { raceHref } from '@/lib/nav';
import { describe } from '@/lib/race/words';
import { shareLink } from '@/lib/shareLink';
import { useCallback, useEffect, useMemo } from 'react';
import { FaChevronLeft, FaChevronRight, FaFilm, FaShareAlt, FaTimes } from 'react-icons/fa';
import { useClock, useRace, useSecond } from '../RaceProvider';

const minutes = (seconds) => Math.max(1, Math.round(seconds / 60));

/** Runs the race as a film: starts and stops it, moves between shots and points the camera. */
export function useDirector({ setFollow }) {
	const { replay, clock, setChosen } = useRace();
	const on = useClock((now) => now.directed);
	const second = useSecond();
	const film = useMemo(() => directRace(replay), [replay]);
	const { index, on: shown, over } = film.shotAt(second);
	const shot = film.shots[index];
	const cars = on && shown && !over ? carsIn(shot, second).join(',') : '';

	const start = useCallback(() => {
		if (clock.time >= replay.end) clock.seek(0);
		clock.direct(film.rate);
		setFollow(true);
		clock.play();
	}, [clock, film, replay, setFollow]);
	const stop = useCallback(() => clock.direct(null), [clock]);
	// The other pages have no Director, so the race goes on there at the visitor's own speed.
	useEffect(() => stop, [stop]);

	// The camera goes to whoever the moment is about, and back out between moments.
	useEffect(() => {
		if (on) setChosen(cars ? cars.split(',') : []);
	}, [on, cars, setChosen]);

	const ended = second >= replay.end;
	useEffect(() => {
		if (on && ended) clock.direct(null);
	}, [on, ended, clock]);

	const go = (way) => {
		clock.seek(Math.ceil(film.step(clock.time, way).from));
		if (!clock.state.playing) clock.play();
	};
	return { on, film, index, shot, shown: shown && !over, over, second, start, stop, go };
}

/** Plays the film when the address asks for it: ?director=1. */
export function useDirectorLink(start) {
	useEffect(() => {
		if (new URLSearchParams(location.search).has('director')) start();
	}, [start]);
}

export function DirectorButton({ director, className = '' }) {
	const { on, film, start, stop } = director;
	const time = `${minutes(film.length)} min`;
	return (
		<button
			type="button"
			aria-pressed={on}
			aria-label={`${time}, the race as a short film`}
			title={`The race in ${time}: the key moments at real speed, the rest fast (D)`}
			onClick={on ? stop : start}
			className={`press inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap ${on ? 'border-gold bg-gold text-black' : 'border-gold/45 bg-gold/10 text-gold hover:border-gold hover:bg-gold/20'} ${className}`}
		>
			<FaFilm aria-hidden />
			{time}
		</button>
	);
}

/** On the empty grid: the two ways to watch. */
export function DirectorInvite({ director }) {
	const { film, start } = director;
	return (
		<div className="pointer-events-none absolute inset-x-0 bottom-14 z-10 flex justify-center px-3 max-lg:bottom-3">
			<button type="button" onClick={start} className="press feed-in pointer-events-auto flex items-center gap-4 rounded-2xl border border-gold/50 bg-black/80 py-2.5 pr-6 pl-2.5 text-left shadow-[0_20px_60px_rgb(0_0_0/0.8),0_0_44px_rgb(255_226_122/0.16)] transition-colors hover:border-gold">
				<span aria-hidden className="grid h-12 w-12 place-items-center rounded-xl bg-gold text-lg text-black"><FaFilm /></span>
				<span>
					<span className="block text-[17px] leading-tight font-bold">Watch it in {minutes(film.length)} minutes</span>
					<span className="block text-[13px] text-text-2">{film.shots.length} moments at real speed, the rest fast</span>
				</span>
			</button>
		</div>
	);
}

function Step({ label, onClick, children }) {
	return (
		<button type="button" aria-label={label} title={label} onClick={onClick} className="press grid h-11 w-9 place-items-center rounded-full text-sm text-white/80 hover:bg-white/12 hover:text-white sm:w-11">
			{children}
		</button>
	);
}

/** What the Director is showing: one line, how far we are, and a link to this very moment. */
export function DirectorCard({ director, className = '' }) {
	const { race, year, round } = useRace();
	const { film, index, shot, shown, over, second, stop, go } = director;
	const event = shown ? happened(shot, second) : null;
	const cars = shown ? carsIn(shot, second) : [];
	const lead = race.drivers[event?.car ?? cars[0]];
	const names = cars.map((car) => race.drivers[car]?.surname ?? car).join(' and ');
	const words =
		event ? describe(event, race)
		: shown ? { title: names ? `Watch ${names}` : 'Watch this', detail: `Lap ${race.lapAt(second)}` }
		: over ? { title: 'The others come home', detail: `Lap ${race.lapAt(second)}` }
		: { title: `On to lap ${race.lapAt(shot.events[0].t)}`, detail: 'Passing the quiet laps' };
	const link = raceHref(year, round, 'replay', { t: Math.floor(shot.from), drivers: carsIn(shot, shot.to).join(',') });
	return (
		<section aria-label="Director" className={`overflow-hidden rounded-2xl border border-white/15 bg-[#0b0b0e]/92 shadow-[0_20px_60px_rgb(0_0_0/0.75)] ${className}`}>
			<div aria-hidden className="flex gap-1 px-3 pt-3">
				{film.shots.map((one, i) => {
					const share = i < index ? 1 : i > index ? 0 : Math.max(0, Math.min(1, (second - one.from) / (one.to - one.from)));
					return (
						<span key={one.from} className="h-1 flex-1 overflow-hidden rounded-full bg-white/18">
							<span className="block h-full origin-left bg-gold" style={{ scale: `${share} 1` }} />
						</span>
					);
				})}
			</div>
			<div className="flex items-center gap-3 py-2 pr-2 pl-3">
				<span aria-hidden className="h-11 w-1.5 shrink-0 rounded-full transition-colors duration-300" style={{ background: lead?.color ?? 'rgb(255 255 255 / 0.25)' }} />
				<div aria-live="polite" className="min-w-0 flex-1">
					<p key={words.title} className="feed-in line-clamp-2 text-[17px] leading-tight font-bold sm:text-xl">{words.title}</p>
					<p className="mt-0.5 truncate text-[13px] text-text-2">{words.detail}</p>
				</div>
				<div className="flex shrink-0 items-center">
					<Step label="Moment before" onClick={() => go(-1)}><FaChevronLeft aria-hidden /></Step>
					<Step label="Next moment" onClick={() => go(1)}><FaChevronRight aria-hidden /></Step>
					<Step label="Share this moment" onClick={() => shareLink(link, `${race.name} ${year}, lap ${race.lapAt(shot.from)}`)}><FaShareAlt aria-hidden /></Step>
					<Step label="Leave the Director" onClick={stop}><FaTimes aria-hidden /></Step>
				</div>
			</div>
		</section>
	);
}
