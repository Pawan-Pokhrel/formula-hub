import { CompareCard } from '@/components/share/Cards';
import { badgeOf, comparisonHref, count, duels, placeText } from '@/lib/compare/compare';
import { getDriverCardImage } from '@/lib/drivers';
import { getCareers, getComparison } from '@/lib/server/comparison';
import { picture, shareImage } from '@/lib/share/picture';
import { getCarImage } from '@/lib/teams';

const CAR_PHOTOS_FROM = 2026;

/** The same score as on the page. */
async function scoreOf({ a, b, choice }) {
	const { career, year, race } = choice;
	if (career) {
		const careers = await getCareers(a, b, choice);
		if (!careers) return { score: ['', ''], label: 'Whole careers', whole: false };
		const field = careers.some((row) => row.world_championships) ? 'world_championships' : 'career_wins';
		return { score: careers.map((row) => row[field]), label: field === 'career_wins' ? 'Wins in their careers' : 'World titles' };
	}
	if (race) return { score: [a, b].map((row) => placeText(row.rounds.find((item) => item.round === race.round))), label: `${race.race_name} ${year}` };
	const list = duels(a.rounds, b.rounds);
	return { score: list.length ? count(list, 'race') : ['', ''], label: `Finished ahead in ${year}` };
}

/** The picture beside a shared comparison: /compare/picture with the comparison's own address. */
export async function GET(request) {
	const { search, searchParams } = new URL(request.url);
	const data = await getComparison(Object.fromEntries(searchParams));
	const { a, b, choice } = data;
	if (!a || !b) return new Response(null, { status: 404 });
	// One address for each comparison, so each picture is made and kept once.
	const address = comparisonHref(choice, '/compare/picture');
	if (address !== `/compare/picture${search}`) return new Response(null, { status: 308, headers: { Location: address } });

	const { isTeam, year, yearB } = choice;
	const side = async (row, at) => ({
		name: row.name,
		color: row.color,
		badge: isTeam && row.position ? row.position : badgeOf(row, isTeam),
		photo: !isTeam && row.face ? await picture(getDriverCardImage(row.code)) : null,
		...(isTeam && { car: at >= CAR_PHOTOS_FROM ? await picture(getCarImage(row.name)) : null }),
	});
	const [left, right, { score, label, whole }] = await Promise.all([side(a, year), side(b, yearB), scoreOf(data)]);
	return shareImage(<CompareCard a={left} b={right} score={score} label={label} />, { whole });
}
