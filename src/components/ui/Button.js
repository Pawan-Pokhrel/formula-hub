import Link from '@/components/common/IntentLink';

const LOOKS = {
	red: 'bg-red text-white shadow-[0_10px_30px_-10px_rgba(225,6,0,0.8)] hover:bg-[#f31a13]',
	glass: 'border border-white/20 bg-white/8 text-white hover:border-white/40 hover:bg-white/14',
	quiet: 'text-white/80 hover:bg-white/10 hover:text-white',
	danger: 'border border-red-400/50 bg-red-500/10 text-red-200 hover:bg-red-500/20',
};

/** Every button and button-like link. `busy` keeps its width and says so to screen readers. */
export default function Button({ look = 'glass', size = 'md', href, busy = false, className = '', children, disabled, ...props }) {
	const classes = `press inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${
		size === 'sm' ? 'h-9 px-4 text-[13px]' : 'h-11 px-6 text-sm'
	} ${LOOKS[look]} ${className}`;
	if (href) {
		return (
			<Link href={href} className={classes} {...props}>
				{children}
			</Link>
		);
	}
	return (
		<button type="button" className={classes} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>
			{busy && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
			{children}
		</button>
	);
}
