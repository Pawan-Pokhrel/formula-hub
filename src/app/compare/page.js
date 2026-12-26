import Comparison from '@/components/compare/Comparison';
import PageShell, { PageHeader } from '@/components/ui/PageShell';
import { Slot, Slots } from '@/components/ui/State';
import { comparisonHref } from '@/lib/compare/compare';
import { getComparison } from '@/lib/server/comparison';
import { Suspense } from 'react';

export async function generateMetadata({ searchParams }) {
	const query = await searchParams;
	const { a, b, choice } = await getComparison(query);
	const { career, year, yearB, race } = choice;
	const plain = { title: 'Compare drivers and teams', description: 'Any two Formula 1 drivers or teams side by side: one race, a season or their whole careers.', alternates: { canonical: '/compare' } };
	if (!a || !b) return plain;
	const when = career ? 'careers' : race ? `${race.race_name} ${year}` : `${year} season`;
	const title = `${a.name} v ${b.name}, ${when}`;
	const picture = { url: comparisonHref(choice, '/compare/picture'), width: 1200, height: 630, alt: title };
	return {
		title,
		description: career ?
				`${a.name} and ${b.name}: titles, wins, podiums, poles and every championship place${yearB !== year ? ', across their eras' : ''}.`
			:	`${a.name} and ${b.name} side by side: points, wins, poles, and who finished ahead in each race of ${year}.`,
		alternates: { canonical: Object.keys(query).length ? comparisonHref(choice) : '/compare' },
		openGraph: { title, siteName: 'FormulaHub', type: 'website', images: [picture] },
		twitter: { card: 'summary_large_image', images: [picture.url] },
	};
}

function Opening() {
	return (
		<PageShell>
			<PageHeader title="Compare" lead="Two drivers or two teams, side by side." />
			<Slots label="Loading the comparison">
				<Slot className="mb-5 h-14" />
				<Slot className="h-[420px] !rounded-3xl md:h-[540px]" />
				<Slot className="mt-10 h-[460px]" />
			</Slots>
		</PageShell>
	);
}

export default function ComparePage({ searchParams }) {
	return (
		<Suspense fallback={<Opening />}>
			<Comparison searchParams={searchParams} />
		</Suspense>
	);
}
