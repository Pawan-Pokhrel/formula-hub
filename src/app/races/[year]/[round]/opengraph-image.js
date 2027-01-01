import { RaceCard } from '@/components/share/Cards';
import { getCircuitOutline } from '@/lib/circuits';
import { getDriverName } from '@/lib/drivers';
import { MINUTES, readApi } from '@/lib/server/data';
import { circuitLine, shareImage, SIZE } from '@/lib/share/picture';
import { getTeamColor } from '@/lib/teams';

export const alt = 'The race: its circuit, date and winner';
export const size = SIZE;
export const contentType = 'image/jpeg';

const RED = '#e10600';
const isNumber = (text) => /^\d{1,4}$/.test(text);

export default async function Image({ params }) {
	const { year, round } = await params;
	const races = isNumber(year) && isNumber(round) ? await readApi(`/races/${year}`, { revalidate: MINUTES }) : null;
	const race = races?.find((item) => item.round === Number(round));
	if (!race) return new Response(null, { status: 404 });
	const over = new Date(race.date) < new Date();
	const winner = over ? (await readApi(`/races/${year}/${round}/result`))?.find((row) => row.position === 1) : null;
	return shareImage(
		<RaceCard
			name={race.race_name}
			year={year}
			line={await circuitLine(getCircuitOutline(race.circuit?.circuit_id))}
			color={winner ? getTeamColor(winner.team_name, year) : RED}
			winner={winner && getDriverName(winner.driver_name)}
			date={new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}
		/>,
		{ whole: !over || Boolean(winner) }
	);
}
