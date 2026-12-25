import RaceGate from '@/components/race/RaceGate';
import LapsView from '@/components/race/laps/LapsView';

export const metadata = { title: 'Laps' };

export default function Page() {
	return (
		<RaceGate>
			<LapsView />
		</RaceGate>
	);
}
