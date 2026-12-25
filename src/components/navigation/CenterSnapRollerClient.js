'use client';

import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './CenterSnapRollerClient.module.css';

const ITEM_WIDTH_PX = 196;
const DRAG_CLICK_THRESHOLD_PX = 6;

function getNearestIndex(viewport, nodes) {
	const centerX = viewport.scrollLeft + viewport.clientWidth / 2;
	let nearestIndex = 0;
	let nearestDistance = Number.POSITIVE_INFINITY;

	nodes.forEach((node, index) => {
		if (!node) return;
		const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
		const distance = Math.abs(nodeCenter - centerX);
		if (distance < nearestDistance) {
			nearestDistance = distance;
			nearestIndex = index;
		}
	});

	return nearestIndex;
}

export default function CenterSnapRollerClient({ items, activeId, ariaLabel }) {
	const router = useRouter();
	const pathname = usePathname();
	const viewportRef = useRef(null);
	const itemRefs = useRef([]);
	const isPointerDownRef = useRef(false);
	const isDraggingRef = useRef(false);
	const dragStartXRef = useRef(0);
	const dragStartScrollLeftRef = useRef(0);
	const [isDragging, setIsDragging] = useState(false);
	const [viewportWidth, setViewportWidth] = useState(0);

	const safeItems = useMemo(
		() => (Array.isArray(items) ? items.filter(Boolean) : []),
		[items]
	);
	const activeIndex = useMemo(() => {
		const idx = safeItems.findIndex((item) => item.id === activeId);
		return idx >= 0 ? idx : 0;
	}, [safeItems, activeId]);
	const [centeredIndex, setCenteredIndex] = useState(activeIndex);

	useEffect(() => {
		setCenteredIndex(activeIndex);
	}, [activeIndex]);

	function centerIndex(index, behavior = 'auto') {
		const viewport = viewportRef.current;
		const target = itemRefs.current[index];
		if (!viewport || !target) return;

		viewport.scrollTo({
			left: target.offsetLeft - (viewport.clientWidth - target.offsetWidth) / 2,
			behavior,
		});
	}

	useEffect(() => {
		const viewport = viewportRef.current;
		if (!viewport) return;
		setViewportWidth(viewport.clientWidth || 0);

		const observer = new ResizeObserver((entries) => {
			const entry = entries[0];
			if (!entry) return;
			setViewportWidth(entry.contentRect.width || 0);
		});
		observer.observe(viewport);

		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!safeItems.length) return;
		const frame = window.requestAnimationFrame(() =>
			centerIndex(activeIndex, 'auto')
		);
		const timer = window.setTimeout(() => centerIndex(activeIndex, 'auto'), 96);

		return () => {
			window.cancelAnimationFrame(frame);
			window.clearTimeout(timer);
		};
	}, [activeIndex, safeItems, viewportWidth]);

	useEffect(() => {
		function handleResize() {
			centerIndex(activeIndex, 'auto');
		}
		window.addEventListener('resize', handleResize);
		return () => window.removeEventListener('resize', handleResize);
	}, [activeIndex]);

	useEffect(() => {
		if (!safeItems.length || typeof router.prefetch !== 'function') return;

		const prefetchAll = () => {
			safeItems.forEach((item) => {
				if (!item?.href || item.href === pathname) return;
				router.prefetch(item.href);
			});
		};

		if (typeof window === 'undefined') {
			prefetchAll();
			return;
		}

		if (typeof window.requestIdleCallback === 'function') {
			const idleId = window.requestIdleCallback(() => prefetchAll());
			return () => window.cancelIdleCallback?.(idleId);
		}

		const timer = window.setTimeout(prefetchAll, 120);
		return () => window.clearTimeout(timer);
	}, [safeItems, pathname, router]);

	if (!safeItems.length) return null;

	function navigateToIndex(index) {
		const item = safeItems[index];
		if (!item) return;
		if (item.id === activeId) return;
		if (pathname === item.href) return;
		router.push(item.href);
	}

	function handleItemClick(index) {
		if (isDraggingRef.current) return;
		const item = safeItems[index];
		if (!item) return;
		setCenteredIndex(index);
		centerIndex(index, 'smooth');
		navigateToIndex(index);
	}

	/** Scrolling only highlights. A driver opens on a click, Enter or a finished drag. */
	function handleScroll() {
		const viewport = viewportRef.current;
		if (viewport) setCenteredIndex(getNearestIndex(viewport, itemRefs.current));
	}

	// Touch scrolls the strip natively, and a tap arrives as a click.
	function handlePointerDown(event) {
		if (event.pointerType === 'touch' || event.button !== 0) return;
		const viewport = viewportRef.current;
		if (!viewport) return;
		isPointerDownRef.current = true;
		isDraggingRef.current = false;
		dragStartXRef.current = event.clientX;
		dragStartScrollLeftRef.current = viewport.scrollLeft;
	}

	function endDrag() {
		isPointerDownRef.current = false;
		setIsDragging(false);
		// The browser sends a click right after the drag. It must not open what it lands on.
		setTimeout(() => {
			isDraggingRef.current = false;
		}, 0);
	}

	function handlePointerMove(event) {
		const viewport = viewportRef.current;
		if (!isPointerDownRef.current || !viewport) return;
		if (event.buttons === 0) {
			endDrag();
			return;
		}
		const deltaX = event.clientX - dragStartXRef.current;
		if (!isDraggingRef.current) {
			if (Math.abs(deltaX) <= DRAG_CLICK_THRESHOLD_PX) return;
			isDraggingRef.current = true;
			setIsDragging(true);
			// Keeps the drag going when the pointer leaves the strip.
			viewport.setPointerCapture(event.pointerId);
		}
		viewport.scrollLeft = dragStartScrollLeftRef.current - deltaX;
		event.preventDefault();
	}

	function handlePointerUp() {
		if (!isPointerDownRef.current) return;
		const viewport = viewportRef.current;
		const wasDragging = isDraggingRef.current;
		endDrag();
		if (!wasDragging || !viewport) return;
		const nearestIndex = getNearestIndex(viewport, itemRefs.current);
		setCenteredIndex(nearestIndex);
		centerIndex(nearestIndex, 'smooth');
		navigateToIndex(nearestIndex);
	}

	const sideSpacerPx = Math.max(0, viewportWidth / 2 - ITEM_WIDTH_PX / 2);

	return (
		<div
			className={styles.shell}
			role="group"
			aria-label={ariaLabel || 'Page roller'}
		>
			<div className={styles.edgeLeft} />
			<div className={styles.edgeRight} />
			<div
				ref={viewportRef}
				className={`${styles.viewport} ${isDragging ? styles.dragging : ''}`}
				onScroll={handleScroll}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={endDrag}
			>
				<div className={styles.track}>
					<div
						className={styles.spacer}
						style={{ width: `${sideSpacerPx}px` }}
					/>
					{safeItems.map((item, index) => {
						const distance = Math.abs(index - centeredIndex);
						const isCentered = distance === 0;
						const isActivePage = item.id === activeId;
						const isHighlighted = isCentered || isActivePage;
						const opacity =
							isHighlighted ? 1
							: distance === 1 ? 0.64
							: distance === 2 ? 0.42
							: 0.28;
						const scale =
							isHighlighted ? 1
							: distance === 1 ? 0.94
							: distance === 2 ? 0.88
							: 0.84;

						return (
							<button
								key={item.id}
								type="button"
								aria-current={isActivePage ? 'page' : undefined}
								ref={(node) => {
									itemRefs.current[index] = node;
								}}
								onClick={() => handleItemClick(index)}
								className={styles.item}
								style={{
									width: `${ITEM_WIDTH_PX}px`,
									maxWidth: `${ITEM_WIDTH_PX}px`,
									opacity,
									transform: `scale(${scale})`,
									borderColor:
										isHighlighted ?
											`rgba(255,255,255,0.72)`
										:	`rgba(255,255,255,0.2)`,
									background:
										isHighlighted ?
											`linear-gradient(120deg, ${item.color}66 0%, ${item.color}2E 100%)`
										:	'rgba(0,0,0,0.35)',
								}}
							>
								{item.logo ?
									<span className={styles.logoWrap}>
										<Image
											src={item.logo}
											alt={item.label}
											fill
											className={styles.logo}
										/>
									</span>
								:	<span
										className={styles.dot}
										style={{ backgroundColor: item.color }}
									/>
								}
								<span className={styles.label}>{item.label}</span>
								{item.meta && <span className={styles.meta}>{item.meta}</span>}
							</button>
						);
					})}
					<div
						className={styles.spacer}
						style={{ width: `${sideSpacerPx}px` }}
					/>
				</div>
			</div>
			<div className={styles.centerMarker} />
		</div>
	);
}
