'use client';

import Link from '@/components/common/IntentLink';
import Activity from '@/components/profile/Activity';
import SessionGuard from '@/components/profile/SessionGuard';
import Button from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageShell';
import { Empty } from '@/components/ui/State';
import { loginHref } from '@/lib/nav';
import { useAuth } from '@/providers/AuthProvider';
import { useEffect } from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import MyRaces from './MyRaces';
import { AllNews } from './News';

const VIEWS = {
	replays: { title: 'Your races', lead: 'The races you saved, and those you had prepared.', personal: 'your races' },
	activity: { title: 'Your activity', lead: 'What you opened, newest first. Only you can see it.', personal: 'your activity' },
	news: { title: 'News', lead: 'Headlines from other sites. Each opens the article where it was written.' },
};

function Body({ view, news }) {
	const { user, isAuthenticated, isLoading } = useAuth();
	if (view === 'news') return <AllNews news={news} />;
	if (isLoading) return null;
	if (!isAuthenticated) {
		return (
			<Empty title={`Sign in to see ${VIEWS[view].personal}`} action={<Button look="red" href={loginHref(`/?view=${view}`)}>Sign in</Button>}>
				The list is kept with your account.
			</Empty>
		);
	}
	return <SessionGuard user={user}>{view === 'replays' ? <MyRaces /> : <Activity />}</SessionGuard>;
}

/** The pages behind Home: /?view=replays, /?view=activity and /?view=news. */
export default function HomeSub({ view, news }) {
	const { title, lead } = VIEWS[view];
	useEffect(() => {
		const before = document.title;
		const mine = `${title} | FormulaHub`;
		const keep = () => document.title !== mine && (document.title = mine);
		keep();
		// Next.js writes the title of Home once more when the page has loaded.
		const watch = new MutationObserver(keep);
		watch.observe(document.head, { childList: true, subtree: true, characterData: true });
		return () => {
			watch.disconnect();
			document.title = before;
		};
	}, [title]);
	return (
		<>
			<Link href="/" className="mb-3 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white">
				<FaArrowLeft aria-hidden className="text-xs" /> Home
			</Link>
			<PageHeader title={title} lead={lead} />
			<Body view={view} news={news} />
		</>
	);
}
