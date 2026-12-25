import Link from '@/components/common/IntentLink';
import { LEGAL_LINKS, MAIN_LINKS, SOURCE_CODE, YOUR_CALL } from '@/lib/nav';
import MotionSwitch from './MotionSwitch';
import RaceLinks from './RaceLinks';

const LINK = 'inline-flex min-h-9 items-center text-[15px] text-text-2 hover:text-white';

/** Without `links` it lists the pages of the race you had open last. */
function Links({ title, links, children }) {
	return (
		<nav aria-label={title}>
			<h2 className="text-sm font-semibold text-white">{title}</h2>
			<ul className="mt-2">
				{links ?
					links.map((link) => (
						<li key={link.href}>
							<Link href={link.href} className={LINK}>{link.label}</Link>
						</li>
					))
				:	<RaceLinks className={LINK} />}
				{children}
			</ul>
		</nav>
	);
}

export default function Footer() {
	return (
		<footer className="relative border-t border-white/10 bg-black/60 px-4 py-12 sm:px-6 lg:px-10">
			<div className="mx-auto max-w-[1500px] min-[1800px]:max-w-[1800px]">
				<div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
					<div>
						<p className="text-2xl font-bold tracking-wide">
							Formula<span className="text-red-500">Hub</span>
						</p>
						<p className="mt-3 max-w-xs text-[15px] text-text-2">Replay a race, find the fight, and see what the pit wall could have done.</p>
						<MotionSwitch className="mt-6" />
					</div>
					<Links title="Explore" links={[...MAIN_LINKS, YOUR_CALL]} />
					<Links title="Open a race" />
					<Links title="About" links={LEGAL_LINKS}>
						<li>
							<a href={SOURCE_CODE} target="_blank" rel="noopener noreferrer" className={LINK}>Source code</a>
						</li>
					</Links>
				</div>
				<p className="mt-10 max-w-4xl border-t border-white/10 pt-6 text-[13px] leading-relaxed text-text-2">
					This website is unofficial and is not associated in any way with the Formula 1 companies. F1, FORMULA ONE,
					FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trade marks of Formula One
					Licensing B.V.
				</p>
			</div>
		</footer>
	);
}
