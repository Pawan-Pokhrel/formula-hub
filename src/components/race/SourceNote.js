'use client';

import { sourceNote } from '@/lib/race/words';
import { useRace } from './RaceProvider';

/** One honest line on every page of a race whose data is less than complete. */
export default function SourceNote({ className = '' }) {
	const { race } = useRace();
	const note = race && sourceNote(race);
	return note && <p className={`rounded-xl border border-amber-200/40 bg-black/75 px-3 py-1.5 text-[13px] text-amber-100 ${className}`}>{note}</p>;
}
