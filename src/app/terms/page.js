import LegalPage from '@/components/legal/LegalPage';
import Link from '@/components/common/IntentLink';

export const metadata = {
	title: 'Terms',
	description: 'The few rules for using FormulaHub.',
};

const SECTIONS = [
	{
		title: 'What this is',
		body: (
			<p>
				FormulaHub is a free fan project for watching past races and trying out strategy. It isn’t connected with
				Formula 1, the FIA or any team.
			</p>
		),
	},
	{
		title: 'Using it',
		body: (
			<>
				<p>Use it for yourself, not for a business. Please don’t:</p>
				<ul>
					<li>copy the data in bulk or resell it</li>
					<li>try to break in, overload the site or use someone else’s account</li>
					<li>present its forecasts as official</li>
				</ul>
			</>
		),
	},
	{
		title: 'Your account',
		body: (
			<p>
				Keep your password to yourself and give an email address you can open. We may close an account that is used to
				harm the site. You can <Link href="/profile">delete yours</Link> whenever you like.
			</p>
		),
	},
	{
		title: 'Forecasts can be wrong',
		body: (
			<p>
				Lap times, overtaking odds and pit calls come from models trained on past races. Each one says how sure it is.
				Don’t use them for betting, or for anything where a wrong answer costs you.
			</p>
		),
	},
	{
		title: 'No guarantee',
		body: (
			<p>
				We work to keep the site correct and running, but it comes as it is. Results are taken from the{' '}
				<Link href="/sources">sources we list</Link>, and they can contain mistakes.
			</p>
		),
	},
	{
		title: 'Changes',
		body: <p>If these rules change, the new version and its date appear on this page.</p>,
	},
];

export default function TermsPage() {
	return (
		<LegalPage
			title="Terms"
			lead="The rules for using the site. There are only a few."
			updated="26 December 2026"
			sections={SECTIONS}
		/>
	);
}
