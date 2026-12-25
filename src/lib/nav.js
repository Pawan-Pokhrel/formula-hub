/** Every place in the menu, once. The desktop menu, the phone menu and the footer read this. */
export const RACE_VIEWS = [
	{ id: 'replay', label: 'Replay', href: '/track', note: 'Watch the race on the map' },
	{ id: 'laps', label: 'Laps', href: '/telemetry', note: 'Lap times, sectors and tyres' },
	{ id: 'strategy', label: 'Strategy', href: '/strategy', note: 'What the pit wall could do' },
	{ id: 'forecast', label: 'Forecast', href: '/predict', note: 'The next lap, predicted' },
];

export const MAIN_LINKS = [
	{ href: '/schedule', label: 'Races', menu: 'races', also: ['/races', '/track', '/telemetry', '/strategy', '/predict'] },
	{ href: '/standings', label: 'Standings' },
	{ href: '/drivers', label: 'Drivers', menu: 'drivers' },
	{ href: '/teams', label: 'Teams', menu: 'teams' },
	{ href: '/compare', label: 'Compare' },
];

export const LEGAL_LINKS = [
	{ href: '/privacy', label: 'Privacy' },
	{ href: '/terms', label: 'Terms' },
	{ href: '/sources', label: 'Data and credits' },
];

/** Pages with their own full-screen layout: no footer under them. */
export const NO_FOOTER = ['/login', '/register', '/track'];

const under = (path, href) => path === href || path.startsWith(`${href}/`);

export const isCurrent = (path, { href, also = [] }) => [href, ...also].some((at) => under(path || '', at));
