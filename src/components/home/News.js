'use client';

import Button from '@/components/ui/Button';
import SafeImage from '@/components/common/SafeImage';
import { Empty, Failed } from '@/components/ui/State';
import { timeAgo } from '@/lib/timeAgo';
import { useRouter } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { FaExternalLinkAlt } from 'react-icons/fa';

const never = () => () => {};

/** "Formula1.com, 3 hours ago". How long ago depends on the visitor's clock. */
function From({ item }) {
	const here = useSyncExternalStore(never, () => true, () => false);
	return (
		<span className="text-[13px] text-white/80">
			{item.source}
			{here && item.published_utc && `, ${timeAgo(item.published_utc)}`}
		</span>
	);
}

/** The whole card opens the article, on the site that wrote it. */
function Open({ item }) {
	return (
		<a href={item.link} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0 after:content-['']">
			{item.title}
			<span className="sr-only"> (opens {item.source} in a new tab)</span>
		</a>
	);
}

function Story({ item, large = false }) {
	return (
		<li className={`group relative isolate flex flex-col justify-end overflow-hidden rounded-2xl border border-white/12 bg-[#101014] transition-ui hover:border-white/45 ${large ? 'min-h-[260px]' : 'min-h-[230px]'}`}>
			{item.image_url && (
				<SafeImage src={item.image_url} alt="" fill hideOnError sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 480px" className="-z-10 object-cover transition-[filter] group-hover:brightness-110" />
			)}
			<div className="bg-[linear-gradient(transparent,rgb(0_0_0/0.82)_34%,rgb(0_0_0/0.92))] p-5 pt-16">
				<h3 className={`leading-snug font-bold text-balance ${large ? 'text-xl' : 'text-lg'}`}>
					<Open item={item} />
				</h3>
				{!large && item.summary && <p className="mt-1.5 line-clamp-2 text-[15px] text-white/85">{item.summary}</p>}
				<p className="mt-2 flex items-center gap-2">
					<From item={item} /> <FaExternalLinkAlt aria-hidden className="text-[11px] text-white/70" />
				</p>
			</div>
		</li>
	);
}

const NONE = { title: 'No news right now', text: 'Headlines are collected every few minutes.' };

/** Five headlines, the newest with its picture. */
export function Headlines({ news }) {
	const router = useRouter();
	if (!news) return <Failed what="the news" onRetry={() => router.refresh()} />;
	if (!news.length) return <Empty title={NONE.title}>{NONE.text}</Empty>;
	const [first, ...rest] = news.slice(0, 5);
	return (
		<div className="panel @container h-full p-5 md:p-6">
			<div className="grid gap-4 @3xl:grid-cols-2 @3xl:gap-6">
				<ul className="grid">
					<Story item={first} large />
				</ul>
				<ul className="flex flex-col justify-between divide-y divide-white/10">
					{rest.map((item) => (
						<li key={item.link} className="relative flex min-h-14 flex-col justify-center gap-0.5 py-2.5">
							<h3 className="text-[15px] leading-snug font-semibold hover:underline">
								<Open item={item} />
							</h3>
							<From item={item} />
						</li>
					))}
				</ul>
			</div>
			<Button look="glass" size="sm" href="/?view=news" className="mt-5">
				All news
			</Button>
		</div>
	);
}

/** Everything we have, newest first. */
export function AllNews({ news }) {
	const router = useRouter();
	if (!news) return <Failed what="the news" onRetry={() => router.refresh()} />;
	if (!news.length) return <Empty title={NONE.title}>{NONE.text}</Empty>;
	return (
		<ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
			{news.map((item) => (
				<Story key={item.link} item={item} />
			))}
		</ul>
	);
}
