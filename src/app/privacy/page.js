import LegalPage from '@/components/legal/LegalPage';
import Link from '@/components/common/IntentLink';

export const metadata = {
	title: 'Privacy',
	description: 'What FormulaHub stores about you, why, and how to delete it.',
};

const SECTIONS = [
	{
		title: 'Without an account',
		body: (
			<>
				<p>
					You can watch races and read the results without telling us who you are. There are no advertising or tracking
					cookies.
				</p>
				<p>
					Your browser remembers a few choices, such as Motion: Full or Calm. They stay on your device. Our server
					sees your IP address while it answers you, and uses it only to stop one address sending too many requests.
				</p>
				<p>
					When you leave, your browser tells our server how fast the first page was: the kind of page, phone or computer, and
					three speed figures. We only add them to a daily count, so nothing is kept about you. Browsers with Global Privacy
					Control on don’t send it.
				</p>
			</>
		),
	},
	{
		title: 'With an account',
		body: (
			<>
				<p>We store:</p>
				<ul>
					<li>your name, email address and, if you add them, a username and a photo</li>
					<li>your password, as a one-way hash that can’t be turned back into the password</li>
					<li>your favourite drivers and teams</li>
					<li>the last 50 things you opened, such as a replay or a comparison, so you can go back to them</li>
				</ul>
				<p>
					We no longer ask for a phone number. If you gave us one before, your profile shows it with a button to remove it.
				</p>
				<p>We use all this to run your account and for nothing else. We don’t sell it or show it to other people.</p>
			</>
		),
	},
	{
		title: 'Staying signed in',
		body: (
			<p>
				Signing in puts two cookies in your browser for 30 days. One is the session itself, and scripts can’t read it. The
				other only says that there is one. Your browser also keeps your name, email and photo address, so the menu can show
				them at once. Signing out removes all of it.
			</p>
		),
	},
	{
		title: 'Signing in with Google',
		body: (
			<p>
				The sign-in and register pages load Google’s button script, so Google sees that your browser opened them. If you
				choose Google, it tells us your name, email address, photo and account number there. We never see your Google
				password. What Google records is covered by Google’s own privacy policy.
			</p>
		),
	},
	{
		title: 'Emails',
		body: (
			<p>
				We email you a code when you register, change your email address or reset your password, and a short note when your
				password changes or somebody registers with your address again. There is no newsletter.
			</p>
		),
	},
	{
		title: 'Seeing, changing and deleting it',
		body: (
			<p>
				Everything we store about you is in your <Link href="/profile">profile</Link>. You can change it there, clear your
				activity, or delete the account. Deleting removes your details, photo, favourites and activity at once, signs you out
				on every device, and can’t be undone.
			</p>
		),
	},
];

export default function PrivacyPage() {
	return (
		<LegalPage
			title="Privacy"
			lead="What we keep, why we keep it, and how to get rid of it. In plain words."
			updated="26 December 2026"
			sections={SECTIONS}
		/>
	);
}
