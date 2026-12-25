'use client';

import CachedAvatarImage from '@/components/common/CachedAvatarImage';
import Link from '@/components/common/IntentLink';
import Button from '@/components/ui/Button';
import { LEGAL_LINKS, MAIN_LINKS, YOUR_CALL, isCurrent } from '@/lib/nav';
import { useRaceLinks } from '@/lib/useLastRace';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FaChevronDown, FaSignOutAlt, FaUserCog } from 'react-icons/fa';
import MotionSwitch from './MotionSwitch';
import { DriversMenu, RacesMenu, TeamsMenu } from './NavMenus';
import SeasonLine from './SeasonLine';

const MENUS = { races: RacesMenu, drivers: DriversMenu, teams: TeamsMenu };
const ACCOUNT = 'account';
const HOVER_CLOSE_MS = 180;
const never = () => () => {};

/** Closes on Escape and on a press outside, and gives focus back to what opened it. */
function useDismiss(open, close, box) {
	useEffect(() => {
		if (!open) return undefined;
		const onKey = (event) => {
			if (event.key !== 'Escape') return;
			close();
			box.current?.querySelector('[aria-expanded=true]')?.focus();
		};
		const onPress = (event) => !box.current?.contains(event.target) && close();
		document.addEventListener('keydown', onKey);
		document.addEventListener('pointerdown', onPress);
		return () => {
			document.removeEventListener('keydown', onKey);
			document.removeEventListener('pointerdown', onPress);
		};
	}, [open, close, box]);
}

/** Tab out of an open menu closes it: it would lie over what has the focus now. */
const closeOnLeave = (close) => (event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && close();

/** Up and Down walk through the links of an open menu. */
function walkLinks(event) {
	const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
	if (!step) return;
	const links = [...event.currentTarget.querySelectorAll('a, button')];
	const at = links.indexOf(document.activeElement);
	event.preventDefault();
	links[(at + step + links.length) % links.length]?.focus();
}

function MainMenu({ path, teamOrder, open, setOpen }) {
	const box = useRef(null);
	const timer = useRef(null);
	const byHover = useRef(false);
	const close = useCallback(() => setOpen(null), [setOpen]);
	useDismiss(open, close, box);
	useEffect(() => () => clearTimeout(timer.current), []);

	const hover = (event, menu) => {
		if (event.pointerType !== 'mouse') return;
		clearTimeout(timer.current);
		if (menu !== open) byHover.current = true;
		setOpen(menu ?? null);
	};
	const leave = (event) => {
		if (event.pointerType !== 'mouse') return;
		timer.current = setTimeout(close, HOVER_CLOSE_MS);
	};
	const Menu = MENUS[open];

	return (
		<nav
			ref={box}
			aria-label="Main"
			className="hidden justify-self-center min-[1200px]:block"
			onPointerEnter={() => clearTimeout(timer.current)}
			onPointerLeave={leave}
			onBlur={closeOnLeave(close)}
		>
			<ul className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/5 p-1.5">
				{MAIN_LINKS.map((item) => {
					const on = isCurrent(path, item);
					return (
						<li
							key={item.href}
							onPointerEnter={(event) => hover(event, item.menu)}
							className={`flex h-10 items-center rounded-xl text-[13px] font-extrabold tracking-[0.09em] uppercase transition-colors ${
								on ? 'bg-red text-white shadow-[0_0_18px_rgba(225,6,0,0.45)]' : 'text-zinc-200 hover:bg-white/10 hover:text-white'
							}`}
						>
							<Link
								href={item.href}
								aria-current={on ? 'page' : undefined}
								onClick={close}
								className={`flex h-full items-center rounded-xl ${item.menu ? 'pr-1 pl-4' : 'px-4'}`}
							>
								{item.label}
							</Link>
							{item.menu && (
								<button
									type="button"
									aria-expanded={open === item.menu}
									aria-controls="main-menu-panel"
									aria-label={`${item.label} menu`}
									onClick={() => {
										// The mouse has already opened it on the way here: a first press keeps it.
										const keep = open !== item.menu || byHover.current;
										byHover.current = false;
										setOpen(keep ? item.menu : null);
									}}
									onKeyDown={(event) => {
										if (event.key !== 'ArrowDown') return;
										event.preventDefault();
										if (open === item.menu) document.querySelector('#main-menu-panel a')?.focus();
										else setOpen(item.menu);
									}}
									className="grid h-full w-8 place-items-center rounded-xl"
								>
									<FaChevronDown aria-hidden className={`text-[11px] transition-[rotate] duration-200 ${open === item.menu ? 'rotate-180' : ''}`} />
								</button>
							)}
						</li>
					);
				})}
			</ul>
			{Menu && (
				<div id="main-menu-panel" className="fixed inset-x-0 top-[68px] px-6 pt-2">
					<div
						key={open}
						onKeyDown={walkLinks}
						className="menu-in mx-auto max-h-[calc(100dvh-100px)] w-full max-w-[1240px] overflow-y-auto rounded-3xl border border-white/15 bg-[#0c0c0f] p-4 shadow-[0_40px_90px_rgba(0,0,0,0.85)]"
					>
						<Menu teamOrder={teamOrder} calendar={MAIN_LINKS[0].href} onPick={close} />
					</div>
				</div>
			)}
		</nav>
	);
}

function Avatar({ user }) {
	const url = user?.avatarUrl || user?.avatarPath;
	const letter = (user?.fullName || user?.username || user?.email || '?').trim().charAt(0).toUpperCase();
	return (
		<span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full border border-white/20 bg-white/8 text-sm font-bold">
			{url ? <CachedAvatarImage src={url} alt="" sizes="44px" className="h-full w-full object-cover" /> : letter}
		</span>
	);
}

function Account({ user, logout, open, setOpen }) {
	const box = useRef(null);
	const close = useCallback(() => setOpen(null), [setOpen]);
	useDismiss(open, close, box);
	const row = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium hover:bg-white/10';
	return (
		<div ref={box} onBlur={closeOnLeave(close)} className="relative hidden sm:block">
			<button type="button" aria-expanded={open} aria-label="Your account" onClick={() => setOpen(open ? null : ACCOUNT)} className="block rounded-full">
				<Avatar user={user} />
			</button>
			{open && (
				<div onKeyDown={walkLinks} className="menu-in absolute right-0 mt-3 w-72 rounded-2xl border border-white/15 bg-[#0c0c0f] p-2 shadow-[0_30px_70px_rgba(0,0,0,0.8)]">
					<p className="truncate px-3 pt-2 pb-3 text-sm text-text-2">Signed in as {user?.fullName || user?.username || user?.email}</p>
					<Link href="/profile" onClick={close} className={row}>
						<FaUserCog aria-hidden className="text-red-400" /> Profile and settings
					</Link>
					<button type="button" onClick={logout} className={row}>
						<FaSignOutAlt aria-hidden className="text-red-400" /> Sign out
					</button>
					<div className="mt-1 border-t border-white/10 px-3 py-3">
						<MotionSwitch />
					</div>
				</div>
			)}
		</div>
	);
}

function PhoneMenu({ path, open, onClose, isAuthenticated, logout, season }) {
	const ref = useRef(null);
	useEffect(() => {
		const dialog = ref.current;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	}, [open]);

	const raceLinks = useRaceLinks();
	const Row = ({ item }) => {
		const on = isCurrent(path, { href: item.href });
		return (
			<li>
				<Link
					href={item.href}
					onClick={onClose}
					aria-current={on ? 'page' : undefined}
					className={`flex min-h-12 items-center rounded-xl px-4 text-[17px] font-semibold ${on ? 'bg-red text-white' : 'text-white/90 active:bg-white/10'}`}
				>
					{item.label}
				</Link>
			</li>
		);
	};
	return (
		<dialog
			ref={ref}
			aria-label="Menu"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			className="phone-menu m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-[#08080a] text-white"
		>
			<div className="flex h-[68px] items-center justify-between border-b border-white/10 px-4 sm:px-6">
				<Logo onClick={onClose} />
				<MenuButton open onClick={onClose} />
			</div>
			<div className="h-[calc(100dvh-68px)] overflow-y-auto px-4 py-5 sm:px-6">
				<SeasonLine season={season} className="mb-4 px-4" />
				<ul className="grid gap-1">
					{[...MAIN_LINKS, YOUR_CALL].map((item) => <Row key={item.href} item={item} />)}
				</ul>
				<h2 className="mt-6 mb-2 px-4 text-sm font-semibold text-text-2">{raceLinks.race.name} {raceLinks.race.year}</h2>
				<ul className="grid grid-cols-2 gap-1">
					{raceLinks.links.map((item) => <Row key={item.href} item={item} />)}
				</ul>
				<div className="mt-6 grid gap-3 border-t border-white/10 pt-6">
					{isAuthenticated ?
						<>
							<Button href="/profile" onClick={onClose}>Profile and settings</Button>
							<Button look="quiet" onClick={logout}>Sign out</Button>
						</>
					:	<>
							<Button href="/register" look="red" onClick={onClose}>Create account</Button>
							<Button href="/login" onClick={onClose}>Sign in</Button>
						</>
					}
				</div>
				<div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
					<MotionSwitch />
					<ul className="flex gap-4 text-sm text-text-2">
						{LEGAL_LINKS.map((item) => (
							<li key={item.href}>
								<Link href={item.href} onClick={onClose} className="inline-flex min-h-11 items-center">{item.label}</Link>
							</li>
						))}
					</ul>
				</div>
			</div>
		</dialog>
	);
}

function Logo(props) {
	return (
		<Link href="/" className="rounded-lg text-2xl font-bold tracking-wide text-white min-[1200px]:text-[28px]" {...props}>
			Formula<span className="text-red-500">Hub</span>
		</Link>
	);
}

function MenuButton({ open = false, onClick }) {
	const bar = 'absolute left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-white transition-[translate,rotate,opacity] duration-200';
	return (
		<button
			type="button"
			aria-label={open ? 'Close menu' : 'Open menu'}
			aria-expanded={open}
			onClick={onClick}
			className="relative h-11 w-11 rounded-xl border border-white/15 bg-white/6 hover:bg-white/12 min-[1200px]:hidden"
		>
			<span className={`${bar} ${open ? 'top-[21px] rotate-45' : 'top-[14px]'}`} />
			<span className={`${bar} top-[21px] ${open ? 'opacity-0' : ''}`} />
			<span className={`${bar} ${open ? 'top-[21px] -rotate-45' : 'top-[28px]'}`} />
		</button>
	);
}

export default function Navbar({ teamOrder = [], season = null }) {
	const path = usePathname();
	const { isAuthenticated, isLoading, user, logout } = useAuth();
	const [phoneOpen, setPhoneOpen] = useState(false);
	// One name for all of them, so opening one closes the other.
	const [menu, setMenu] = useState(null);
	const closePhone = useCallback(() => setPhoneOpen(false), []);
	// Who is signed in is known only in the browser. Until then the place stays empty, so the
	// menu never offers "Sign in" to somebody who already is.
	const inBrowser = useSyncExternalStore(never, () => true, () => false);

	return (
		<header className="site-header fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/85 backdrop-blur-xl">
			<div className="mx-auto grid h-[68px] max-w-[1800px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 min-[1200px]:grid-cols-[1fr_auto_1fr]">
				<div className="justify-self-start">
					<Logo />
				</div>
				<MainMenu path={path} teamOrder={teamOrder} open={menu === ACCOUNT ? null : menu} setOpen={setMenu} />
				<div className="flex min-w-11 items-center justify-end gap-3 justify-self-end">
					<SeasonLine season={season} className={`mr-2 hidden ${isAuthenticated ? 'min-[1360px]:block' : 'min-[1520px]:block'}`} />
					{inBrowser &&
						(isAuthenticated ? <Account user={user} logout={logout} open={menu === ACCOUNT} setOpen={setMenu} />
						: !isLoading && (
							<div className="hidden items-center gap-1 sm:flex">
								<Button href="/login" look="quiet" size="sm">Sign in</Button>
								<Button href="/register" look="red" size="sm">Create account</Button>
							</div>
						))}
					<MenuButton onClick={() => setPhoneOpen(true)} />
				</div>
			</div>
			<PhoneMenu path={path} open={phoneOpen} onClose={closePhone} isAuthenticated={isAuthenticated} logout={logout} season={season} />
		</header>
	);
}
