'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import {
	FaBolt,
	FaBroadcastTower,
	FaChartPie,
	FaFlagCheckered,
	FaHome,
	FaHistory,
	FaNewspaper,
	FaStar,
	FaThumbtack,
	FaTrophy,
} from 'react-icons/fa';

const ICONS = {
	overview: FaHome,
	race: FaFlagCheckered,
	operations: FaBroadcastTower,
	championship: FaTrophy,
	weekend: FaBroadcastTower,
	analytics: FaChartPie,
	news: FaNewspaper,
	saved: FaStar,
	activities: FaHistory,
};

const springTransition = {
	type: 'spring',
	stiffness: 420,
	damping: 34,
	mass: 0.8,
};

export default function DashboardSidebar({
	items,
	activeId,
	onSelect,
	pinned,
	onTogglePinned,
}) {
	const [hovered, setHovered] = useState(false);
	const expanded = pinned || hovered;

	return (
		<motion.aside
			layout
			transition={springTransition}
			className={`relative hidden min-h-0 shrink-0 self-stretch overflow-hidden rounded-[14px] border border-white/12 bg-[#050507]/78 shadow-[0_24px_70px_rgba(0,0,0,0.38)] backdrop-blur-2xl lg:flex lg:flex-col ${
				expanded ? 'w-64' : 'w-20'
			}`}
			onMouseEnter={() => {
				if (!pinned) setHovered(true);
			}}
			onMouseLeave={() => {
				if (!pinned) setHovered(false);
			}}
		>
			<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_6%,rgba(239,68,68,0.18),transparent_34%),linear-gradient(135deg,rgba(255,255,255,0.08),transparent_28%)]" />
			<div className="pointer-events-none absolute inset-x-3 top-14 h-px bg-linear-to-r from-transparent via-red-300/35 to-transparent" />

			<div className="relative z-10 flex items-center justify-between border-b border-white/8 px-4 py-4">
				<div className="inline-flex items-center gap-2">
					<motion.span
						layout
						className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-300/20 bg-red-500/10 text-red-100 shadow-[0_0_22px_rgba(239,68,68,0.16)] transition-all ${
							expanded ?
								'opacity-0 max-w-0 overflow-hidden border-transparent bg-transparent'
							:	'opacity-100 max-w-10'
						}`}
					>
						<FaBolt className="text-sm" />
					</motion.span>
					<motion.p
						layout
						className={`text-[10px] font-bold uppercase tracking-[0.22em] text-red-100/90 transition-opacity ${
							expanded ? 'opacity-100' : 'opacity-0'
						}`}
					>
						Race Control
					</motion.p>
				</div>
				<motion.button
					type="button"
					onClick={() => onTogglePinned(!pinned)}
					whileHover={{ scale: 1.05, rotate: pinned ? 0 : -8 }}
					whileTap={{ scale: 0.96 }}
					transition={springTransition}
					className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border text-sm transition-colors ${
						pinned ?
							'border-red-300/35 bg-red-500/18 text-red-100 shadow-[0_0_22px_rgba(239,68,68,0.16)] hover:bg-red-500/28'
						:	'border-white/12 bg-white/5 text-gray-300 hover:border-white/20 hover:bg-white/10 hover:text-white'
					}`}
					aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar'}
					title={pinned ? 'Unpin sidebar' : 'Pin sidebar'}
				>
					<FaThumbtack />
				</motion.button>
			</div>

			<nav className="relative z-10 flex-1 space-y-1.5 px-2.5 py-3">
				{items.map((item) => {
					const Icon = ICONS[item.id] || FaHome;
					const active = activeId === item.id;
					return (
						<motion.button
							key={item.id}
							layout
							type="button"
							onClick={() => onSelect(item.id)}
							whileHover={{
								x: expanded ? 4 : 0,
								scale: expanded ? 1.015 : 1.04,
							}}
							whileTap={{ scale: 0.985 }}
							transition={springTransition}
							className={`group relative flex h-11 w-full cursor-pointer items-center overflow-hidden rounded-full border px-3 text-left transition-colors duration-300 ${
								active ? 'border-red-300/28 text-red-50' : 'border-transparent text-zinc-400 hover:text-white'
							}`}
							title={item.label}
						>
							{active && (
								<>
									<motion.span
										layoutId="dashboard-sidebar-active-glow"
										className="absolute inset-y-0 -left-2 right-0 rounded-full bg-red-500/18 blur-xl"
										transition={springTransition}
									/>
									<motion.span
										layoutId="dashboard-sidebar-active-pill"
										className="absolute inset-0 rounded-full border border-red-300/28 bg-linear-to-r from-red-500/28 via-red-500/14 to-white/7 shadow-[0_0_28px_rgba(239,68,68,0.24)]"
										transition={springTransition}
									/>
									<motion.span
										layoutId="dashboard-sidebar-active-rail"
										className="absolute left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-red-300 shadow-[0_0_18px_rgba(248,113,113,0.8)]"
										transition={springTransition}
									/>
								</>
							)}
							<span className="absolute inset-0 rounded-full bg-white/0 transition-colors duration-300 group-hover:bg-white/6" />
							<motion.span
								className="relative z-10 inline-flex h-5 w-5 shrink-0 items-center justify-center"
								whileHover={{ rotate: active ? 0 : -6, scale: 1.12 }}
								transition={springTransition}
							>
								<Icon
									className={`text-base transition-colors duration-300 ${
										active ? 'text-red-100' : 'text-zinc-400 group-hover:text-red-100'
									}`}
								/>
							</motion.span>
							<motion.span
								layout
								className={`relative z-10 ml-3 overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300 ${
									expanded ? 'max-w-[140px] opacity-100' : 'max-w-0 opacity-0'
								} ${active ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-100'}`}
							>
								{item.label}
							</motion.span>
						</motion.button>
					);
				})}
			</nav>
		</motion.aside>
	);
}
