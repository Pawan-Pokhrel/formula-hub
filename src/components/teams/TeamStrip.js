import RoundStrip from '@/components/ui/RoundStrip';
import { points } from '@/lib/season';

/** A team's season: points from every round, poured in against the best round anyone had. */
export default function TeamStrip({ year, races, rounds, most }) {
	const results = new Map(rounds.map((item) => [item.round, item]));
	return (
		<RoundStrip
			year={year}
			races={races}
			cell={(race) => {
				const item = results.get(race.round);
				if (!item) return { big: '–', text: `${race.race_name}: not in this race` };
				const places = item.finishes.filter(Boolean);
				const won = places.includes(1);
				return {
					look: won ? 'win' : item.points > 0 ? 'finish' : 'none',
					fill: won ? 0 : item.points / most,
					big: points(item.points),
					small: places.length ? places.map((place) => `P${place}`).join(' ') : 'no finish',
					text: `${race.race_name}: ${points(item.points)} ${item.points === 1 ? 'point' : 'points'}, ${places.length ? `finished ${places.join(' and ')}` : 'neither car finished'}`,
				};
			}}
		/>
	);
}
