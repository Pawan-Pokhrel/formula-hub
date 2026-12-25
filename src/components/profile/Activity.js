'use client';

import Link from '@/components/common/IntentLink';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { Empty, Failed, Slot, Slots } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import { clearHistory, deleteHistoryItem, getHistory } from '@/lib/api/historyApi';
import { teamVars } from '@/lib/color';
import { timeAgo } from '@/lib/timeAgo';
import toast from '@/lib/toast';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { FaList, FaThLarge, FaTrashAlt } from 'react-icons/fa';
import { useAsk } from './SessionGuard';

const MOST = 50; // the server keeps no more
const VIEWS = [
	{ value: 'cards', label: 'Cards', icon: <FaThLarge aria-hidden /> },
	{ value: 'list', label: 'List', icon: <FaList aria-hidden /> },
];
const KINDS = { Comparison: 'Comparison', Prediction: 'Forecast', Simulation: 'Replay', Strategy: 'Strategy' };
const GRID = 'grid gap-4 sm:grid-cols-2 min-[1500px]:grid-cols-3';

function Item({ item, view, onDelete }) {
	const cards = view === 'cards';
	const kind = KINDS[item.activity_type] ?? item.activity_type;
	return (
		<li
			style={teamVars(item.color_hex)}
			className={`standing relative isolate flex overflow-hidden rounded-2xl border border-white/12 transition-ui focus-within:border-white/50 hover:border-white/40 ${
				cards ? 'min-h-40 flex-col p-5' : 'items-center gap-4 py-2.5 pr-2 pl-4'
			}`}
		>
			{item.image_url && (
				<span aria-hidden className={`pointer-events-none -z-10 ${cards ? 'absolute right-0 bottom-3 h-20 w-3/5' : 'relative h-10 w-24 shrink-0 max-sm:hidden'}`}>
					<Image src={item.image_url} alt="" fill sizes="280px" className="object-contain object-right opacity-75" />
				</span>
			)}
			<div className={`min-w-0 flex-1 ${cards ? 'pr-10' : ''}`}>
				<p className="text-[13px] text-white/85">
					{kind}, <time dateTime={item.created_at}>{timeAgo(item.created_at)}</time>
				</p>
				<h3 className={`font-semibold ${cards ? 'mt-1 text-lg leading-snug' : 'truncate text-[15px]'}`}>
					{item.reference_url ?
						// The whole card opens it; the delete button lies above.
						<Link href={item.reference_url} className="after:absolute after:inset-0 after:content-['']">
							{item.title}
						</Link>
					:	item.title}
				</h3>
				<p className={`text-[13px] text-white/85 ${cards ? 'mt-0.5 max-w-[60%]' : 'truncate'}`}>{item.subtitle}</p>
			</div>
			<button
				type="button"
				onClick={onDelete}
				aria-label={`Delete ${item.title}`}
				className={`z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/75 hover:bg-black/45 hover:text-white ${cards ? 'absolute top-2 right-2' : 'relative'}`}
			>
				<FaTrashAlt aria-hidden className="text-sm" />
			</button>
		</li>
	);
}

export default function Activity() {
	const ask = useAsk();
	const [items, setItems] = useState(null);
	const [error, setError] = useState(null);
	const [view, setView] = useState('cards');
	const [asking, setAsking] = useState(false);
	const [clearing, setClearing] = useState(false);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let gone = false;
		ask(() => getHistory(null, MOST)).then(
			(list) => !gone && setItems(list),
			(reason) => !gone && setError(reason)
		);
		return () => {
			gone = true;
		};
	}, [ask, attempt]);

	const remove = async (item) => {
		const refused = await ask(() => deleteHistoryItem(null, item.id)).then(() => null, (reason) => reason);
		// 404: another tab has deleted it already.
		if (refused && refused.status !== 404) toast.error(`“${item.title}” is still there. ${refused.message}`);
		else {
			setItems((list) => list.filter(({ id }) => id !== item.id));
			toast('Deleted from your activity.');
		}
	};
	const clear = async () => {
		setClearing(true);
		const refused = await ask(clearHistory).then(() => null, (reason) => reason);
		setClearing(false);
		if (refused) toast.error(`Your activity is still there. ${refused.message}`);
		else {
			setItems([]);
			setAsking(false);
			toast.success('Your activity is cleared.');
		}
	};

	if (error) {
		return (
			<Failed
				what="your activity"
				error={error}
				onRetry={() => {
					setError(null);
					setAttempt(attempt + 1);
				}}
			/>
		);
	}
	if (!items) {
		return (
			<Slots label="Loading your activity" className={GRID}>
				{[0, 1, 2].map((at) => (
					<Slot key={at} className="h-40 rounded-2xl" />
				))}
			</Slots>
		);
	}
	if (!items.length) {
		return (
			<Empty title="Nothing here yet" action={<Button look="red" href="/schedule">Choose a race</Button>}>
				Open a replay, a comparison, a strategy or a forecast and it appears here, so you can go back to it.
			</Empty>
		);
	}
	return (
		<>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
				<Tabs as="choice" size="sm" label="Show as" items={VIEWS} value={view} onChange={setView} />
				<Button look="quiet" size="sm" onClick={() => setAsking(true)}>
					<FaTrashAlt aria-hidden className="text-xs" /> Clear all
				</Button>
			</div>
			<ul className={view === 'cards' ? GRID : 'space-y-2'}>
				{items.map((item) => (
					<Item key={item.id} item={item} view={view} onDelete={() => remove(item)} />
				))}
			</ul>
			<Dialog open={asking} onClose={() => setAsking(false)} title="Clear all your activity?">
				<p className="text-[15px] text-text-2">
					{items.length === 1 ? 'One entry' : `All ${items.length} entries`} will be deleted. This can’t be undone. Your favourites stay.
				</p>
				<div className="mt-6 flex flex-wrap gap-3">
					<Button look="red" busy={clearing} onClick={clear}>
						Clear all
					</Button>
					<Button onClick={() => setAsking(false)}>Keep it</Button>
				</div>
			</Dialog>
		</>
	);
}
