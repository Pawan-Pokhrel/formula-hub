import { raceHref } from '@/lib/nav';
import { redirect } from 'next/navigation';

export default async function Page({ params, searchParams }) {
	const { year, round } = await params;
	redirect(raceHref(year, round, 'replay', await searchParams));
}
