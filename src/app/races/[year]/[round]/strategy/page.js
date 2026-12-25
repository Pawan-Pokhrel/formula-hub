import RaceGate from '@/components/race/RaceGate';
import StrategyView from '@/components/race/strategy/StrategyView';

export const metadata = { title: 'Strategy' };

export default function Page() {
	return (
		<RaceGate>
			<StrategyView />
		</RaceGate>
	);
}
