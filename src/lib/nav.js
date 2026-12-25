/** The pages of one race; raceHref(year, round, id) makes the address. */
export const RACE_VIEWS = [
	{ id: 'replay', label: 'Replay', note: 'Watch the race on the map' },
	{ id: 'laps', label: 'Laps', note: 'Lap times, sectors and tyres' },
	{ id: 'strategy', label: 'Strategy', note: 'What the pit wall could do' },
	{ id: 'forecast', label: 'Forecast', note: 'The next lap, predicted' },
];

/** Every place in the menu, once. The desktop menu, the phone menu and the footer read this. */
export const MAIN_LINKS = [
	{ href: '/races', label: 'Races', menu: 'races' },
	{ href: '/standings', label: 'Standings' },
	{ href: '/drivers', label: 'Drivers', menu: 'drivers' },
	{ href: '/teams', label: 'Teams', menu: 'teams' },
	{ href: '/compare', label: 'Compare' },
];

/** Smaller places: in the Races menu, the phone menu and the footer. */
export const YOUR_CALL = { href: '/your-call/spain-2021', label: 'You make the call' };

export const LEGAL_LINKS = [
	{ href: '/models', label: 'How good the models are' },
	{ href: '/privacy', label: 'Privacy' },
	{ href: '/terms', label: 'Terms' },
	{ href: '/sources', label: 'Data and credits' },
];

export const SOURCE_CODE = 'https://github.com/Pawan-Pokhrel/formula-hub';

/** Pages with their own full-screen layout: no footer under them. */
const NO_FOOTER = ['/login', '/register'];

const under = (path, href) => path === href || path.startsWith(`${href}/`);

export const isCurrent = (path, { href, also = [] }) => [href, ...also].some((at) => under(path || '', at));

/** The address of a race: raceHref(2021, 4), raceHref(2021, 4, 'laps', { drivers: 'HAM,VER' }). */
export function raceHref(year, round, view, params) {
	const query = new URLSearchParams(Object.entries(params ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== ''));
	return `/races/${year}/${round}${view ? `/${view}` : ''}${query.size ? `?${query.toString().replaceAll('%2C', ',')}` : ''}`;
}

/** Sign in, and come back to this page. */
export const loginHref = (next) => `/login?next=${encodeURIComponent(next)}`;

export const hidesFooter = (path) => NO_FOOTER.some((at) => under(path, at)) || /^\/races\/.+\/(replay|strategy|forecast)$/.test(path);

const KINDS = ['races', 'standings', 'drivers', 'teams', 'compare', 'models', 'your-call'];

/** What sort of page an address is, without which driver or race: 'home', 'driver', 'replay'. */
export function pageKind(path) {
	const [first, second, , view] = path.split('/').filter(Boolean);
	if (!first) return 'home';
	if (first === 'races' && second) return RACE_VIEWS.some(({ id }) => id === view) ? view : 'other';
	if (second && (first === 'drivers' || first === 'teams')) return first.slice(0, -1);
	return KINDS.includes(first) ? first : 'other';
}
