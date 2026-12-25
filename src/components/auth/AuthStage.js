'use client';

import Link from '@/components/common/IntentLink';
import { useAuth } from '@/providers/AuthProvider';
import Image from 'next/image';
import { FaArrowLeft } from 'react-icons/fa';
import css from './stage.module.css';

/** The room both account pages share: the car at night, the start lights, and the glass card. */
export default function AuthStage({ children }) {
	const { isAuthenticated } = useAuth();
	return (
		<div className="relative isolate flex min-h-dvh flex-col overflow-clip bg-black">
			<div aria-hidden className={`${css.car} -z-10`}>
				<div className={css.turn}>
					<Image src="/images/stage-car.avif" alt="" fill sizes="(orientation: portrait) 180vh, 100vw" priority unoptimized />
				</div>
				<div className={css.shade} />
			</div>

			<header className="flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
				<Link href="/" className="text-2xl font-bold tracking-wide drop-shadow-[0_2px_10px_#000]">
					Formula<span className="text-red-500">Hub</span>
				</Link>
				<Link
					href="/"
					className="press inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-black/45 px-5 text-sm font-semibold backdrop-blur-md hover:border-white/40"
				>
					<FaArrowLeft aria-hidden className="text-xs" /> Home
				</Link>
			</header>

			<div className="mx-auto grid w-full max-w-[1800px] flex-1 items-center gap-10 px-4 pt-8 pb-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(420px,480px)] lg:px-14">
				<p aria-hidden className="sticky bottom-10 hidden self-end drop-shadow-[0_6px_24px_#000] lg:block">
					<span className="block pl-1 font-script text-[clamp(52px,5.4vw,104px)] leading-[0.95] text-white">Lights out,</span>
					<span className="block font-hero text-[clamp(44px,5vw,96px)] leading-[0.95] font-black tracking-[-0.03em] uppercase">
						and away
						<br />
						we go
					</span>
				</p>
				<div className="mx-auto w-full max-w-[480px]">
					<div aria-hidden className={`${css.gantry} relative z-10 mx-auto -mb-5`} data-out={isAuthenticated}>
						{[0, 1, 2, 3, 4].map((at) => (
							<span key={at} className={css.light} style={{ '--at': at }} />
						))}
					</div>
					<div className={`${css.card} px-5 pt-12 pb-7 sm:px-9 sm:pb-9`}>{children}</div>
				</div>
			</div>
		</div>
	);
}

/** The top of the card. Focus lands here when one step follows another, so it is read out. */
export function AuthTitle({ title, children, moved = false }) {
	return (
		<div className="mb-6">
			<h1 ref={moved ? focusOnce : undefined} tabIndex={-1} className="text-[28px] leading-tight font-bold tracking-[-0.02em] outline-none">
				{title}
			</h1>
			{children && <p className="mt-2 text-[15px] text-text-2">{children}</p>}
		</div>
	);
}

const focusOnce = (heading) => heading?.focus({ preventScroll: true });
