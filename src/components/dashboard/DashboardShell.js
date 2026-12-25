'use client';

import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';

const WIDGET_BENTO_CLASSES = {
	'next-race': 'lg:col-span-7 xl:col-span-7 min-h-[360px] xl:min-h-[420px]',
	'last-race': 'lg:col-span-12 xl:col-span-8 min-h-[430px] xl:min-h-[520px]',
	'title-fight': 'lg:col-span-7 xl:col-span-7 min-h-[500px] xl:min-h-[560px]',
	'constructor-battle':
		'lg:col-span-5 xl:col-span-5 min-h-[500px] xl:min-h-[560px]',
	'upcoming-sessions':
		'lg:col-span-5 xl:col-span-5 min-h-[360px] xl:min-h-[420px]',
	'session-results': 'lg:col-span-8 xl:col-span-8 min-h-[460px]',
	'starting-grid': 'lg:col-span-4 xl:col-span-4 min-h-[460px]',
	'f1-news': 'lg:col-span-12 xl:col-span-12 min-h-[620px]',
	'saved-races': 'lg:col-span-12 xl:col-span-12 min-h-[620px]',
};

const DASHBOARD_ZONES = [
	{
		id: 'hero',
		label: 'Hero Zone',
		kicker: 'Race Control',
		description: 'Primary race window and season pulse',
		widgets: ['last-race', 'next-race', 'upcoming-sessions'],
	},
	{
		id: 'championship',
		label: 'Championship Zone',
		kicker: 'Standings',
		description: 'Driver and constructor pressure maps',
		widgets: ['title-fight', 'constructor-battle'],
	},
	{
		id: 'analytics',
		label: 'Analytics Zone',
		kicker: 'Telemetry',
		description: 'Weekend status, sessions, grids, and saved runs',
		widgets: [
			'session-results',
			'starting-grid',
			'saved-races',
		],
	},
	{
		id: 'news',
		label: 'Formula1.com',
		kicker: 'Latest News',
		description: 'Latest Formula 1 signal',
		widgets: ['f1-news'],
	},
];

const zoneHeaderVariants = {
	initial: { opacity: 0, y: 10, filter: 'blur(10px)' },
	animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

const widgetVariants = {
	initial: { opacity: 0, y: 18, filter: 'blur(14px)', scale: 0.985 },
	animate: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 },
	exit: { opacity: 0, y: -12, filter: 'blur(10px)', scale: 0.99 },
};

function getWidgetZone(widgetId) {
	return (
		DASHBOARD_ZONES.find((zone) => zone.widgets.includes(widgetId)) ||
		DASHBOARD_ZONES[2]
	);
}

function groupWidgetsByZone(widgetIds) {
	const grouped = DASHBOARD_ZONES.map((zone) => ({
		...zone,
		widgetIds: widgetIds.filter(
			(widgetId) => getWidgetZone(widgetId).id === zone.id
		),
	})).filter((zone) => zone.widgetIds.length > 0);

	const groupedIds = new Set(grouped.flatMap((zone) => zone.widgetIds));
	const ungrouped = widgetIds.filter((widgetId) => !groupedIds.has(widgetId));

	if (ungrouped.length === 0) return grouped;

	return [
		...grouped,
		{
			id: 'custom',
			label: 'Workspace Zone',
			kicker: 'Pinned',
			description: 'Custom dashboard widgets',
			widgetIds: ungrouped,
		},
	];
}

function DashboardWidgetFrame({ widgetId, className, children, index }) {
	return (
		<motion.div
			layout
			layoutId={`dashboard-widget-${widgetId}`}
			variants={widgetVariants}
			initial="initial"
			animate="animate"
			exit="exit"
			transition={{
				type: 'spring',
				stiffness: 260,
				damping: 30,
				mass: 0.8,
				delay: index * 0.035,
			}}
			className={`min-h-0 ${className}`}
		>
			{children}
		</motion.div>
	);
}

export default function DashboardShell({
	widgetIds,
	renderWidget,
	spanMap = {},
	layoutMode = 'grid',
}) {
	const safeIds = Array.isArray(widgetIds) ? widgetIds : [];
	const zones = groupWidgetsByZone(safeIds);

	if (layoutMode === 'race-ops') {
		const [mainId, ...sideIds] = safeIds;
		return (
			<div
				className={`grid grid-cols-1 gap-5 ${sideIds.length > 0 ? 'xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}`}
			>
				<div className="min-w-0">{renderWidget(mainId)}</div>
				{sideIds.length > 0 && (
					<div className="min-w-0 space-y-5">
						{sideIds.map((widgetId) => (
							<div key={widgetId}>{renderWidget(widgetId)}</div>
						))}
					</div>
				)}
			</div>
		);
	}

	return (
		<LayoutGroup id={`dashboard-${layoutMode}`}>
			<div className="flex h-full w-full min-h-0 flex-col gap-6">
				<AnimatePresence mode="popLayout">
					{zones.map((zone, zoneIndex) => (
						<motion.section
							key={zone.id}
							layout
							className="space-y-3"
							initial={{ opacity: 0, y: 16, filter: 'blur(12px)' }}
							animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
							exit={{ opacity: 0, y: -10, filter: 'blur(10px)' }}
							transition={{
								duration: 0.34,
								delay: zoneIndex * 0.04,
								ease: [0.22, 1, 0.36, 1],
							}}
						>
							<motion.div
								variants={zoneHeaderVariants}
								initial="initial"
								animate="animate"
								className="flex items-end justify-between gap-4 px-1"
							>
								<div>
									<p className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-300/75">
										{zone.kicker}
									</p>
									<h2 className="mt-1 text-lg font-black uppercase tracking-wide text-white md:text-xl">
										{zone.label}
									</h2>
								</div>
								<p className="hidden max-w-sm text-right text-xs leading-5 text-zinc-400 lg:block">
									{zone.description}
								</p>
							</motion.div>
							<div className="grid min-h-0 w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 xl:auto-rows-[minmax(150px,auto)]">
								{zone.widgetIds.map((widgetId, index) => (
									<DashboardWidgetFrame
										key={widgetId}
										widgetId={widgetId}
										index={index}
										className={`${zone.widgetIds.length === 1 ? 'md:col-span-2' : ''} ${WIDGET_BENTO_CLASSES[widgetId] || 'lg:col-span-6'} ${spanMap[widgetId] || ''}`}
									>
										{renderWidget(widgetId)}
									</DashboardWidgetFrame>
								))}
							</div>
						</motion.section>
					))}
				</AnimatePresence>
			</div>
		</LayoutGroup>
	);
}
