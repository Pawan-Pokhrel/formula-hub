'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { useRace } from './RaceProvider';
import { usePlayerActions } from './Player';

/** For the list behind "?". */
export const PLAYER_KEYS = [
	['Space or K', 'Play or pause'],
	['← →', 'Back or forward 5 seconds'],
	['Shift with ← →', 'Previous or next lap'],
	['↑ ↓', 'Follow the car ahead or behind'],
	[', and .', 'Slower or faster'],
	['P and N', 'Previous or next key moment'],
	['Digits, then Enter', 'Go to that lap'],
	['Esc', 'Stop following'],
];

const DIGITS_MS = 2500;
/** Controls that use a key themselves keep it: all of them where you type or pick from a list… */
const TAKES_KEYS = 'input:not([type=checkbox], [type=range]), textarea, select, [contenteditable], [role=combobox], [role=listbox], dialog';
/** …and only the arrows on the line of the race, tabs and choices. */
const TAKES_ARROWS = '[type=range], [role=tab], [role=radio]';
const ARROWS = /^(Arrow|Home|End|Page)/;

/** Keys that work anywhere on a race page. `more` adds keys of the page: { b: () => … }. */
export function useRaceKeys(more = {}) {
	const { race, clock, car, choose } = useRace();
	const actions = usePlayerActions();
	const typed = useRef({ text: '', at: 0 });

	const onKeyDown = useEffectEvent((event) => {
		if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
		const { target, key } = event;
		if (target.closest?.(TAKES_KEYS) || (ARROWS.test(key) && target.closest?.(TAKES_ARROWS))) return;
		const presses = target.closest?.('button, a, summary');
		if (presses && (key === ' ' || key === 'Enter')) return;

		const neighbour = (way) => {
			const board = race.board(clock.time)?.filter((row) => row.active);
			if (!board) return;
			const at = board.findIndex((row) => row.id === car);
			const next = board[at === -1 ? 0 : Math.max(0, Math.min(board.length - 1, at + way))];
			if (next && next.id !== car) choose(next.id);
		};
		const moves = {
			' ': clock.toggle,
			k: clock.toggle,
			ArrowLeft: () => (event.shiftKey ? actions.previousLap() : actions.step(-5)),
			ArrowRight: () => (event.shiftKey ? actions.nextLap() : actions.step(5)),
			ArrowUp: () => neighbour(-1),
			ArrowDown: () => neighbour(1),
			',': clock.slower,
			'.': clock.faster,
			n: () => actions.moment(1),
			p: () => actions.moment(-1),
			Escape: () => choose(null),
			...more,
		};
		if (/^\d$/.test(key)) {
			const now = Date.now();
			typed.current = { text: (now - typed.current.at < DIGITS_MS ? typed.current.text : '') + key, at: now };
			event.preventDefault();
			return;
		}
		if (key === 'Enter' && typed.current.text && Date.now() - typed.current.at < DIGITS_MS * 2) {
			actions.toLap(Number(typed.current.text));
			typed.current = { text: '', at: 0 };
			return;
		}
		const move = moves[key.length === 1 ? key.toLowerCase() : key];
		if (!move) return;
		event.preventDefault();
		move();
	});

	useEffect(() => {
		const listen = (event) => onKeyDown(event);
		document.addEventListener('keydown', listen);
		return () => document.removeEventListener('keydown', listen);
	}, []);
}
