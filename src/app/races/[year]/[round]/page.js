import { raceHref } from '@/lib/nav';
import { redirect } from 'next/navigation';

export default async function Page({ params }) {
	const { year, round } = await params;
	redirect(raceHref(year, round, 'replay'));
}
