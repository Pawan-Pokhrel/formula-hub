import ModelsView from '@/components/models/ModelsView';
import { keepLastPage, MINUTES, readApi } from '@/lib/server/data';

export const metadata = {
	title: 'How often the models are right',
	description: 'Every overtaking chance, pit call and lap forecast on this site, marked on races the models had never seen, beside the simplest guess.',
	alternates: { canonical: '/models' },
};

export default async function ModelsPage() {
	const card = await readApi('/models/scorecard', { revalidate: 60 * MINUTES });
	keepLastPage();
	return <ModelsView card={card} />;
}
