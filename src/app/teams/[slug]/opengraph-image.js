import { TeamCard } from '@/components/share/Cards';
import { points } from '@/lib/season';
import { getSeason } from '@/lib/server/story';
import { picture, shareImage, SIZE } from '@/lib/share/picture';
import { CURRENT_SEASON, getCarImage, getTeamBySlug } from '@/lib/teams';

export const alt = 'The team, its car and its season so far';
export const size = SIZE;
export const contentType = 'image/jpeg';

export default async function Image({ params }) {
	const team = getTeamBySlug((await params).slug);
	if (!team) return new Response(null, { status: 404 });
	const [story, car] = await Promise.all([getSeason(CURRENT_SEASON), picture(getCarImage(team.id))]);
	const row = story?.teams.find((item) => item.slug === team.slug);
	return shareImage(
		<TeamCard
			color={team.color}
			name={team.name}
			position={row?.position}
			car={car}
			pills={row?.position ? [`P${row.position} in ${CURRENT_SEASON}`, `${points(row.points)} points`] : [String(CURRENT_SEASON)]}
		/>,
		{ whole: Boolean(story) }
	);
}
