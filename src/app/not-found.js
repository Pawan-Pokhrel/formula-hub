import OffTrack from '@/components/shell/LazyOffTrack';
import Circuit from '@/components/ui/Circuit';
import PageShell from '@/components/ui/PageShell';

export const metadata = { title: 'Off track' };

/** A car from above that missed the corner, with its marks across the gravel. */
function InTheGravel() {
	return (
		<svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
			<ellipse cx="55.5" cy="57" rx="11.5" ry="7.5" className="fill-[#b89a6a]/30" transform="rotate(18 55.5 57)" />
			<g transform="translate(56 58) rotate(38) scale(0.66)">
				<path d="M-20 -4.4C-15 -4.4-11 -3.6-6 -3M-20 1C-15 1-11 2.4-6 3" fill="none" className="stroke-[#d8bd8c]/60" strokeWidth="1.1" strokeLinecap="round" />
				<g className="fill-white/80">
					<rect x="-6.4" y="-4" width="3.4" height="2" rx="0.6" />
					<rect x="-6.4" y="2" width="3.4" height="2" rx="0.6" />
					<rect x="3" y="-3.8" width="3" height="1.8" rx="0.6" />
					<rect x="3" y="2" width="3" height="1.8" rx="0.6" />
				</g>
				<path d="M-8 -2.6h1.4v5.2H-8zM8 -3h1.3v6H8zM-6.6 -1.5 0 -1.9 3 -0.9 8.6 -0.5v1L3 0.9 0 1.9-6.6 1.5z" className="fill-red" />
			</g>
		</svg>
	);
}

export default function NotFound() {
	return (
		<PageShell className="grid min-h-[70dvh] items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
			<div>
				<p aria-hidden className="font-hero text-[120px] leading-none font-extrabold tracking-[-0.05em] text-red md:text-[200px]">404</p>
				<h1 className="mt-4 text-[34px] leading-[1.02] font-bold tracking-[-0.03em] md:text-[52px]">Off track</h1>
				<p className="mt-4 max-w-md text-lg text-text-2">This page doesn’t exist, and the car is in the gravel.</p>
				<OffTrack />
			</div>
			<div className="relative mx-auto w-full max-w-[640px] max-lg:order-first max-lg:hidden">
				<Circuit race="spa" title="The circuit of Spa-Francorchamps, with a car in the gravel" draw weight={1.6} className="w-full text-white" />
				<InTheGravel />
			</div>
		</PageShell>
	);
}
