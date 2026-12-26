import LapsView from '@/components/race/laps/LapsView';

export const metadata = { title: 'Laps' };

/** No gate here: every race since 1950 has a result, also without a replay. */
export default function Page() {
	return <LapsView />;
}
