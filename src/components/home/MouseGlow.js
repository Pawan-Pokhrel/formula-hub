'use client';

import { useEffect, useRef } from 'react';

export default function MouseGlow() {
	const glowRef = useRef(null);

	useEffect(() => {
		const glow = glowRef.current;
		if (!glow) return;

		let frame;
		const handleMove = (e) => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				glow.style.transform = `translate(${e.clientX - 250}px, ${e.clientY - 250}px)`;
			});
		};

		window.addEventListener('pointermove', handleMove);
		return () => {
			window.removeEventListener('pointermove', handleMove);
			cancelAnimationFrame(frame);
		};
	}, []);

	return (
		<div
			ref={glowRef}
			className="pointer-events-none absolute left-0 top-0 z-[1] h-[500px] w-[500px] rounded-full bg-red-600/[0.07] blur-[100px] transition-transform duration-300 ease-out"
			aria-hidden="true"
		/>
	);
}
