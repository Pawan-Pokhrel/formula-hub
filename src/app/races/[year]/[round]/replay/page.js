import RaceGate from '@/components/race/RaceGate';
import ReplayView from '@/components/race/replay/ReplayView';

export const metadata = { title: 'Replay' };

export default function Page() {
	return (
		<RaceGate>
			<ReplayView />
		</RaceGate>
	);
}
