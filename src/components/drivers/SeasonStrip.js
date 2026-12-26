import RoundStrip from '@/components/ui/RoundStrip';
import { points, resultKind, resultText } from '@/lib/season';

function Move({ item }) {
	const by = item.finish && item.grid ? item.grid - item.finish : 0;
	return (
		<>
			{item.grid ? `from ${item.grid}` : 'pit lane'}
			{by !== 0 && <span className="block font-bold">{by > 0 ? `▲ ${by}` : `▼ ${-by}`}</span>}
		</>
	);
}

/** A driver's season: from where they started to where they finished, every round. */
export default function SeasonStrip({ year, races, rounds }) {
	const results = new Map(rounds.map((item) => [item.round, item]));
	return (
		<RoundStrip
			year={year}
			races={races}
			cell={(race) => {
				const item = results.get(race.round);
				const kind = resultKind(item);
				if (!kind) return { big: '–', text: `${race.race_name}: not in this race` };
				const from = item.grid ? `started ${item.grid}` : 'started from the pit lane';
				const end = item.finish ? `finished ${item.finish}` : `did not finish (${item.status ?? resultText(item.finish_text)})`;
				return {
					look: kind,
					big: resultText(item.finish_text),
					small: <Move item={item} />,
					text: `${race.race_name}: ${from}, ${end}, ${points(item.points)} ${item.points === 1 ? 'point' : 'points'}`,
				};
			}}
		/>
	);
}
