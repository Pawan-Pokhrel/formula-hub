'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

const TEAM_ACCENT_COLORS = {
	ferrari: '#ef4444',
	fer: '#ef4444',
	mercedes: '#22d3ee',
	mer: '#22d3ee',
	mclaren: '#fb923c',
	mcl: '#fb923c',
	'red bull': '#3b82f6',
	'red bull racing': '#3b82f6',
	rbr: '#3b82f6',
	williams: '#38bdf8',
	alpine: '#f472b6',
	'aston martin': '#34d399',
	haas: '#d4d4d8',
	audi: '#f43f5e',
	cadillac: '#94a3b8',
	rb: '#818cf8',
	'racing bulls': '#818cf8',
};

const DEFAULT_ACCENT = '#ef4444';

function normalizeAccentKey(value) {
	return String(value || '')
		.trim()
		.toLowerCase();
}

function resolveAccentColor({ accentColor, accentKey, teamName, title }) {
	if (accentColor) return accentColor;

	const candidates = [accentKey, teamName, title].map(normalizeAccentKey);
	for (const candidate of candidates) {
		if (!candidate) continue;
		if (TEAM_ACCENT_COLORS[candidate]) return TEAM_ACCENT_COLORS[candidate];
		const match = Object.entries(TEAM_ACCENT_COLORS).find(([key]) =>
			candidate.includes(key)
		);
		if (match) return match[1];
	}

	return DEFAULT_ACCENT;
}

function hexToRgbTriplet(hex) {
	const clean = String(hex || DEFAULT_ACCENT)
		.replace('#', '')
		.trim();
	const normalized =
		clean.length === 3 ?
			clean
				.split('')
				.map((char) => char + char)
				.join('')
		:	clean;
	const r = parseInt(normalized.slice(0, 2), 16);
	const g = parseInt(normalized.slice(2, 4), 16);
	const b = parseInt(normalized.slice(4, 6), 16);

	if ([r, g, b].some((value) => Number.isNaN(value))) return '239 68 68';
	return `${r} ${g} ${b}`;
}

export default function DashboardCard({
	title,
	subtitle,
	rightSlot,
	mediaSrc,
	mediaAlt,
	mediaClassName,
	bodyScrollable = true,
	cardClassName = '',
	bodyClassName = '',
	cardStyle,
	fitContent = false,
	fillHeight,
	accentColor,
	accentKey,
	teamName,
	children,
}) {
	const shouldFillHeight = fillHeight ?? !fitContent;
	const bodyOverflowClass =
		bodyScrollable && shouldFillHeight ? 'overflow-y-auto' : 'overflow-visible';
	const cardHeightClass = shouldFillHeight ? 'h-full' : 'h-fit';
	const bodyFlexClass = shouldFillHeight ? 'flex-1' : '';
	const resolvedAccentColor = resolveAccentColor({
		accentColor,
		accentKey,
		teamName,
		title,
	});
	const accentRgb = hexToRgbTriplet(resolvedAccentColor);
	const mergedCardStyle = {
		'--dashboard-card-accent': accentRgb,
		'--dashboard-card-mouse-x': '50%',
		'--dashboard-card-mouse-y': '0%',
		...cardStyle,
	};

	const handlePointerMove = (event) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const x = ((event.clientX - rect.left) / rect.width) * 100;
		const y = ((event.clientY - rect.top) / rect.height) * 100;
		event.currentTarget.style.setProperty('--dashboard-card-mouse-x', `${x}%`);
		event.currentTarget.style.setProperty('--dashboard-card-mouse-y', `${y}%`);
	};

	const handlePointerLeave = (event) => {
		event.currentTarget.style.setProperty('--dashboard-card-mouse-x', '50%');
		event.currentTarget.style.setProperty('--dashboard-card-mouse-y', '0%');
	};

	return (
		<motion.div
			className={`dashboard-widget-card group relative flex ${cardHeightClass} flex-col overflow-hidden rounded-lg border border-white/10 bg-[#07080a]/82 p-5 shadow-[0_18px_48px_rgba(0,0,0,0.32),0_1px_0_rgba(255,255,255,0.055)_inset] backdrop-blur-2xl md:p-6 ${cardClassName}`}
			style={mergedCardStyle}
			onPointerMove={handlePointerMove}
			onPointerLeave={handlePointerLeave}
			whileHover={{
				y: -2,
				scale: 1.003,
				boxShadow:
					'0 24px 64px rgba(0,0,0,0.38), 0 14px 36px rgb(var(--dashboard-card-accent) / 0.08), 0 1px 0 rgba(255,255,255,0.08) inset',
			}}
			transition={{
				type: 'spring',
				stiffness: 260,
				damping: 28,
				mass: 0.9,
			}}
		>
			<div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/24 to-transparent opacity-80" />
			<div className="pointer-events-none absolute -inset-px rounded-[inherit] bg-[radial-gradient(circle_at_var(--dashboard-card-mouse-x)_var(--dashboard-card-mouse-y),rgba(120,0,0,0.35),rgba(40,0,0,0.22)_20%,rgba(0,0,0,0)_60%),linear-gradient(180deg,rgba(25,0,0,0.15),rgba(0,0,0,0.65))] opacity-60 transition-opacity duration-500 group-hover:opacity-100" />
			<div className="pointer-events-none absolute -inset-12 rounded-[inherit] bg-[radial-gradient(circle_at_50%_0%,rgb(var(--dashboard-card-accent)_/_0.08),transparent_48%)] opacity-35 blur-2xl transition-opacity duration-700 group-hover:opacity-55" />
			<div className="pointer-events-none absolute inset-[1px] rounded-[7px] bg-linear-to-br from-white/[0.065] via-white/[0.018] to-transparent opacity-60" />
			{mediaSrc && (
				<>
					<div className="pointer-events-none absolute inset-0">
						<div className="absolute inset-0 bg-linear-to-br from-black/72 via-black/42 to-black/80" />
						<Image
							src={mediaSrc}
							alt={mediaAlt || title}
							fill
							className={`object-cover opacity-32 brightness-90 saturate-110 transition-all duration-700 group-hover:scale-[1.035] group-hover:opacity-50 group-hover:brightness-110 ${mediaClassName || ''}`}
						/>
						<div className="absolute inset-0 bg-linear-to-br from-black/68 via-transparent to-black/78" />
					</div>
				</>
			)}
			<div className="relative z-10 mb-5 flex items-start justify-between gap-3 border-b border-white/8 pb-4">
				<div>
					<p className="text-[10px] font-black uppercase tracking-[0.24em] text-zinc-300">
						{title}
					</p>
					{subtitle && (
						<p className="mt-1.5 text-sm leading-5 text-zinc-500">{subtitle}</p>
					)}
				</div>
				<div className="inline-flex items-center gap-2">{rightSlot}</div>
			</div>
			<div
				className={`relative z-10 ${bodyFlexClass} pr-1 ${bodyOverflowClass} ${bodyClassName}`}
			>
				{children}
			</div>
		</motion.div>
	);
}
