import YourCall from '@/components/yourcall/YourCall';
import { Empty } from '@/components/ui/State';
import PageShell from '@/components/ui/PageShell';
import { WALLS, WALL_IDS } from '@/lib/race/yourCalls';
import { keepLastPage, MINUTES, readApi } from '@/lib/server/data';
import { notFound } from 'next/navigation';

export const generateStaticParams = () => WALL_IDS.map((id) => ({ id }));

export async function generateMetadata({ params }) {
	const wall = WALLS[(await params).id];
	if (!wall) return {};
	return {
		title: `You make the call: ${wall.short}`,
		description: `${wall.title} Take the decision on the ${wall.wall} pit wall, then see what the engineer and the team did.`,
	};
}

export default async function Page({ params }) {
	const { id } = await params;
	if (!WALLS[id]) notFound();
	const prepared = await readApi('/models/your-calls', { revalidate: 60 * MINUTES });
	keepLastPage();
	const call = prepared?.calls.find((one) => one.id === id);
	if (!call) {
		return (
			<PageShell>
				<Empty title="This call can’t be loaded right now">Reload the page in a minute.</Empty>
			</PageShell>
		);
	}
	return <YourCall key={id} call={call} />;
}
