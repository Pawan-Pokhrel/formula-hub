'use client';

import { useEffect, useRef, useState } from 'react';
import { FaChartBar, FaClock, FaCogs } from 'react-icons/fa';

const STATS = [
	{
		value: 6,
		display: (n) => `${n}`,
		label: 'Integrated analytics modules',
		help: 'Schedule, standings, track, prediction, strategy, dashboard',
		icon: FaCogs,
	},
	{
		value: 100,
		display: () => '2021–26',
		label: 'Race data range in project',
		help: 'Replay and model workflows backed by multi-season files',
		icon: FaChartBar,
	},
	{
		value: 60,
		display: (n) => (n >= 60 ? '<1min' : `${n}s`),
		label: 'To run first scenario',
		help: 'Open predict or strategy and start simulating immediately',
		icon: FaClock,
	},
];

function CountUpValue({ target, display }) {
	const [count, setCount] = useState(0);
	const ref = useRef(null);
	const started = useRef(false);

	useEffect(() => {
		const node = ref.current;
		if (!node) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting && !started.current) {
					started.current = true;
					const duration = 1200;
					const start = performance.now();

					const tick = (now) => {
						const progress = Math.min((now - start) / duration, 1);
						setCount(Math.floor(progress * target));
						if (progress < 1) requestAnimationFrame(tick);
					};

					requestAnimationFrame(tick);
				}
			},
			{ threshold: 0.4 }
		);

		observer.observe(node);
		return () => observer.disconnect();
	}, [target]);

	return (
		<p
			ref={ref}
			className="font-mono text-3xl font-extrabold tabular-nums tracking-tight text-white"
		>
			{display(count)}
		</p>
	);
}

export default function Stats() {
	return (
		<section className="px-6 py-20 md:px-10 lg:px-16">
			<div className="mx-auto max-w-7xl rounded-3xl border border-white/10 bg-linear-to-b from-zinc-800/25 via-black/75 to-black/80 p-7 md:p-10">
				<div className="mb-8">
					<p className="text-xs font-bold uppercase tracking-[0.2em] text-red-500">
						Value snapshot
					</p>
					<h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
						Built to be fast, practical, and decision-focused
					</h2>
				</div>
				<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
					{STATS.map((item) => {
						const Icon = item.icon;

						return (
							<div
								key={item.label}
								className="group rounded-2xl border border-white/10 bg-white/3 p-5 transition-colors duration-300 hover:border-red-500/25 hover:bg-white/5"
							>
								<div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/30 bg-red-600/10 text-red-500 shadow-[0_0_15px_rgba(220,38,38,0.2)]">
									<Icon size={16} />
								</div>
								<CountUpValue
									target={item.value}
									display={item.display}
								/>
								<p className="mt-1 text-sm font-medium text-zinc-100">
									{item.label}
								</p>
								<p className="mt-2 text-sm leading-relaxed text-zinc-400">
									{item.help}
								</p>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
