import Button from '@/components/ui/Button';
import { usePlayerActions } from './Player';
import { useRace } from './RaceProvider';

const SHARES = [0.3, 0.5, 0.7];

/** Three laps to start from, for pages that have nothing to say on the grid. */
export default function GoToLap() {
	const { race } = useRace();
	const { toLap } = usePlayerActions();
	const laps = SHARES.map((share) => Math.round(race.totalLaps * share)).filter((lap) => lap > 1);
	if (!laps.length) return null;
	return (
		<div className="flex flex-wrap items-center gap-2 text-[15px] text-text-2">
			Go to
			{laps.map((lap) => (
				<Button key={lap} size="sm" onClick={() => toLap(lap)} className="max-sm:h-11">Lap {lap}</Button>
			))}
		</div>
	);
}
