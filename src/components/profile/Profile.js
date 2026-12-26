'use client';

import PageShell, { Section } from '@/components/ui/PageShell';
import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import { toRgb } from '@/lib/color';
import { getCarImage, getTeamColor } from '@/lib/teams';
import { useAuth } from '@/providers/AuthProvider';
import Activity from './Activity';
import Avatar from './Avatar';
import DeleteAccount from './DeleteAccount';
import Details from './Details';
import Favourites from './Favourites';
import Security from './Security';
import SessionGuard from './SessionGuard';
import { useFavourites } from './useFavourites';

const PARTS = [
	['details', 'Your details'],
	['favourites', 'Favourites'],
	['security', 'Sign-in and security'],
	['activity', 'Activity'],
	['delete', 'Delete account'],
];
const TITLES = Object.fromEntries(PARTS);
const RED = '#E10600';

/** The person's own plate, in the colour of their first favourite team. */
function Plate({ user, team }) {
	const [first, ...rest] = user.fullName.split(' ');
	const surname = rest.join(' ') || first;
	const car = team && getCarImage(team);
	return (
		<TeamSurface color={team ? getTeamColor(team) : RED} kind={car ? 'team' : 'plate'} className="!rounded-3xl" bodyClass="@container p-6 md:p-9">
			<div className="relative z-10 flex flex-wrap items-center gap-x-8 gap-y-5">
				<Avatar user={user} className="h-24 w-24 text-3xl md:h-36 md:w-36 md:text-5xl" />
				<div className="min-w-0 flex-1 basis-64">
					<p className="text-sm font-semibold text-white/90">Your profile</p>
					<h1 className="mt-1 break-words drop-shadow-[0_6px_20px_rgb(0_0_0/0.35)]">
						{rest.length > 0 && <span className="block pl-0.5 font-script text-[36px] leading-none md:text-[52px]">{first} </span>}
						<span
							className="block font-hero leading-[0.98] font-black tracking-[-0.03em] uppercase"
							style={{ fontSize: `clamp(26px, ${Math.min(car ? 6.4 : 8, (car ? 48 : 74) / Math.max(surname.length, 6))}cqw, 72px)` }}
						>
							{surname}
						</span>
					</h1>
					<p className="mt-4 flex flex-wrap gap-2">
						{user.username && <span className="pill wrap-anywhere">{user.username}</span>}
						<span className="pill wrap-anywhere">{user.email}</span>
						{team && <span className="pill">{team}</span>}
					</p>
				</div>
			</div>
			{car && (
				<SurfaceCar src={car} sizes="450px" priority floor="h-10 max-lg:hidden" box="right-6 bottom-5 h-24 w-[450px] max-lg:hidden" reflection="right-6 -bottom-19 h-24 w-[450px] max-lg:hidden" />
			)}
		</TeamSurface>
	);
}

function Page({ user }) {
	const { favourites, saving, change, retry } = useFavourites();
	const [team] = favourites.teams;
	return (
		<PageShell lamps={[toRgb(team ? getTeamColor(team) : RED).join(' '), '225 6 0']}>
			<Plate user={user} team={team} />
			<div className="gap-12 lg:grid lg:grid-cols-[200px_minmax(0,1fr)]">
				<nav aria-label="On this page" className="mt-12 max-lg:hidden">
					<ul className="sticky top-28 border-l border-white/15">
						{PARTS.map(([id, title]) => (
							<li key={id}>
								<a
									href={`#${id}`}
									className="-ml-px flex min-h-11 items-center border-l-2 border-transparent pl-5 text-[15px] text-text-2 transition-colors hover:border-red hover:text-white"
								>
									{title}
								</a>
							</li>
						))}
					</ul>
				</nav>
				<div className="min-w-0">
					<Section id="details" title={TITLES.details}>
						<Details user={user} />
					</Section>
					<Section
						id="favourites"
						title={TITLES.favourites}
						lead="The drivers and teams you follow. Your first team colours this page."
						actions={
							<p role="status" className="text-sm text-text-2">
								{saving ? 'Saving…' : ''}
							</p>
						}
					>
						<Favourites favourites={favourites} onChange={change} onRetry={retry} />
					</Section>
					<Section id="security" title={TITLES.security}>
						<Security user={user} />
					</Section>
					<Section id="activity" title={TITLES.activity} lead="What you opened, newest first. Only you can see it.">
						<Activity />
					</Section>
					<Section id="delete" title={TITLES.delete}>
						<DeleteAccount user={user} />
					</Section>
				</div>
			</div>
		</PageShell>
	);
}

export default function Profile() {
	const { user } = useAuth();
	// The page frame sends everyone else to sign in.
	if (!user) return null;
	return (
		<SessionGuard user={user}>
			<Page user={user} />
		</SessionGuard>
	);
}
