import LegalPage from '@/components/legal/LegalPage';

export const metadata = {
	title: 'Data and credits',
	description: 'Where FormulaHub gets its results, timing, news, photos and pictures.',
};

const Out = ({ href, children }) => (
	<a href={href} target="_blank" rel="noreferrer">
		{children}
	</a>
);

const SECTIONS = [
	{
		title: 'Results, standings and calendar',
		body: (
			<p>
				From <Out href="https://jolpi.ca">Jolpica F1</Out>, which continues the Ergast archive back to 1950. Its data
				is shared under{' '}
				<Out href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</Out>: free to use with credit,
				not for business, and passed on under the same terms.
			</p>
		),
	},
	{
		title: 'Lap times, tyres and car positions',
		body: (
			<p>
				Read with <Out href="https://docs.fastf1.dev">FastF1</Out>, an open-source library. Race replays are prepared once from this and then
				kept. We don’t offer the raw data for download.
			</p>
		),
	},
	{
		title: 'News',
		body: (
			<p>
				Headlines come from the public news feed of <Out href="https://www.formula1.com">formula1.com</Out> and open
				there.
			</p>
		),
	},
	{
		title: 'Photos, cars and team badges',
		body: (
			<p>
				Driver photos, car pictures and team badges belong to Formula 1, the teams and their photographers. They are
				here so you can recognise who is who, on a free site with no advertising. If one is yours and you want it
				gone, open an issue on <Out href="https://github.com/Pawan-Pokhrel/formula-hub/issues">GitHub</Out> and it will be
				removed. The site works without them.
			</p>
		),
	},
	{
		title: 'Circuit lines and flags',
		body: (
			<p>
				Circuit outlines are drawn from the path the cars took in our own replays. Flags are from{' '}
				<Out href="https://gitlab.com/catamphetamine/country-flag-icons">country-flag-icons</Out> (MIT).
			</p>
		),
	},
	{
		title: 'Forecasts and the race engineer',
		body: (
			<p>
				Lap forecasts, overtaking odds and pit calls are our own models, trained on past races. They are estimates,
				not facts from Formula 1.
			</p>
		),
	},
];

export default function SourcesPage() {
	return (
		<LegalPage
			title="Data and credits"
			lead="Every number on this site comes from somewhere. This is where."
			updated="26 December 2026"
			sections={SECTIONS}
		/>
	);
}
