import PageShell, { PageHeader } from '@/components/ui/PageShell';

/** A page of plain text, beside the red racing line. `sections` are { title, body }. */
export default function LegalPage({ title, lead, updated, sections, children }) {
	return (
		<PageShell width="read">
			<PageHeader title={title} lead={lead} />
			<div className="relative pl-6 md:pl-10">
				<span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-linear-to-b from-red via-red/40 to-transparent shadow-[0_0_12px_rgb(225_6_0/0.8)]" />
				<div className="space-y-10">
					{sections.map(({ title: heading, body }, index) => (
						<section key={heading}>
							<h2 className="flex gap-3 text-xl font-bold">
								<span aria-hidden className="text-red-400 tabular-nums">
									{index + 1}
								</span>
								{heading}
							</h2>
							<div className="mt-3 space-y-3 text-base leading-relaxed text-pretty text-white/80 [&_a]:font-medium [&_a]:text-white [&_a]:underline [&_a]:decoration-red-400 [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
								{body}
							</div>
						</section>
					))}
				</div>
				{children}
				<p className="mt-12 text-sm text-text-2">Last changed {updated}.</p>
			</div>
		</PageShell>
	);
}
