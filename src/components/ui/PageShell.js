/** The space of a page: below the menu, centred, and lit by two soft lamps of its own. */
const WIDTHS = { read: 'max-w-3xl', normal: 'max-w-[1500px] min-[1800px]:max-w-[1800px]', full: '' };

export default function PageShell({ lamps = ['225 6 0', '225 6 0'], width = 'normal', className = '', children }) {
	return (
		<div className="page-lamps relative px-4 pt-24 pb-20 sm:px-6 lg:px-10" style={{ '--lamp-a': lamps[0], '--lamp-b': lamps[1] ?? lamps[0] }}>
			<div className={`mx-auto w-full ${WIDTHS[width]} ${className}`}>{children}</div>
		</div>
	);
}

/** One title for every page. `motif` is the page's own picture, faint behind the right side. */
export function PageHeader({ eyebrow, title, lead, actions, motif, className = '' }) {
	return (
		<header className={`relative mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 ${className}`}>
			{motif && (
				<div aria-hidden className="page-motif pointer-events-none absolute -top-10 right-0 -z-10 hidden md:block">
					{motif}
				</div>
			)}
			<div className="min-w-0">
				{eyebrow && <p className="mb-2 text-sm font-semibold text-red-300">{eyebrow}</p>}
				<h1 className="text-[28px] leading-[1.08] font-bold tracking-[-0.02em] text-balance md:text-4xl min-[1800px]:text-[44px]">{title}</h1>
				{lead && <p className="mt-3 max-w-2xl text-base text-pretty text-text-2">{lead}</p>}
			</div>
			{actions && <div className="flex flex-wrap items-end gap-3">{actions}</div>}
		</header>
	);
}

export function Section({ title, lead, actions, className = '', children, ...props }) {
	return (
		<section className={`mt-12 ${className}`} {...props}>
			<div className="mb-5 flex flex-wrap items-end justify-between gap-4">
				<div>
					<h2 className="text-xl font-bold tracking-[-0.01em] md:text-2xl">{title}</h2>
					{lead && <p className="mt-1.5 max-w-2xl text-[15px] text-text-2">{lead}</p>}
				</div>
				{actions}
			</div>
			{children}
		</section>
	);
}
