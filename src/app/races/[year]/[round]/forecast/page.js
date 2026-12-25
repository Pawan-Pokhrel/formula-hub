import RaceGate from '@/components/race/RaceGate';
import ForecastView from '@/components/race/forecast/ForecastView';

export const metadata = { title: 'Forecast' };

export default function Page() {
	return (
		<RaceGate>
			<ForecastView />
		</RaceGate>
	);
}
