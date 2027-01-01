import { DriverCard } from '@/components/share/Cards';
import { getDriverBySlug, getDriverCardImage } from '@/lib/drivers';
import { points } from '@/lib/season';
import { getSeason } from '@/lib/server/story';
import { picture, shareImage, SIZE } from '@/lib/share/picture';
import { CURRENT_SEASON } from '@/lib/teams';

export const alt = 'The driver, their team and their season so far';
export const size = SIZE;
export const contentType = 'image/jpeg';

export default async function Image({ params }) {
	const driver = getDriverBySlug((await params).slug);
	if (!driver) return new Response(null, { status: 404 });
	const [story, photo] = await Promise.all([getSeason(CURRENT_SEASON), picture(getDriverCardImage(driver.code))]);
	const row = story?.drivers.find((item) => item.code === driver.code);
	return shareImage(
		<DriverCard
			color={driver.teamColor}
			name={driver.fullName}
			team={driver.teamName}
			number={driver.number}
			photo={photo}
			pills={row?.position ? [`P${row.position} in ${CURRENT_SEASON}`, `${points(row.points)} points`] : [String(CURRENT_SEASON)]}
		/>,
		{ whole: Boolean(story) }
	);
}
