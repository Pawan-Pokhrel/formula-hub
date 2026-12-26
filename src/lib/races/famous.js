/**
 * Races worth watching, and why, in one line each. Every line was checked against the stored
 * result and the events of the replay; check again before changing one. `t` is the second just
 * before the moment, for the link.
 */
export const FAMOUS = [
	{ year: 2021, round: 22, name: 'Abu Dhabi', circuit: 'yas_marina', team: 'Red Bull', cars: 'VER,HAM', t: 5330, line: 'Level on points before the race, and Verstappen passed Hamilton on the last lap.' },
	{ year: 2021, round: 14, name: 'Italy', circuit: 'monza', team: 'McLaren', cars: 'HAM,VER', t: 2160, line: 'Verstappen and Hamilton collided on lap 26, and McLaren finished first and second.' },
	{ year: 2021, round: 19, name: 'São Paulo', circuit: 'interlagos', team: 'Mercedes', cars: 'HAM,VER', t: 4585, line: 'Hamilton started tenth and passed Verstappen for the lead on lap 59.' },
	{ year: 2021, round: 11, name: 'Hungary', circuit: 'hungaroring', team: 'Alpine', cars: 'OCO,VET', t: 0, line: 'A pile-up at the start opened the way for Ocon, who won for the first time from eighth.' },
	{ year: 2021, round: 4, name: 'Spain', circuit: 'catalunya', team: 'Mercedes', cars: 'HAM,VER', t: 4850, line: 'Hamilton stopped once more, fell 22 seconds behind and caught Verstappen on lap 60.' },
	{ year: 2022, round: 10, name: 'Great Britain', circuit: 'silverstone', team: 'Ferrari', cars: 'SAI,LEC', t: 7340, line: 'Sainz passed his teammate Leclerc on lap 43 and won for the first time.' },
	{ year: 2021, round: 15, name: 'Russia', circuit: 'sochi', team: 'Mercedes', cars: 'NOR,HAM', t: 5060, line: 'Norris led in the rain on the wrong tyres. Hamilton passed him on lap 51.' },
	{ year: 2021, round: 6, name: 'Azerbaijan', circuit: 'baku', team: 'Red Bull', cars: 'VER,PER', t: 5195, line: 'Verstappen crashed out of the lead on lap 46, and Pérez won after the restart.' },
	{ year: 2021, round: 10, name: 'Great Britain', circuit: 'silverstone', team: 'Mercedes', cars: 'HAM,LEC', t: 6830, line: 'Verstappen crashed out on lap 1. Hamilton caught Leclerc for the win on lap 50.' },
	{ year: 2022, round: 1, name: 'Bahrain', circuit: 'bahrain', team: 'Ferrari', cars: 'LEC,VER', t: 5480, line: 'Both Red Bulls stopped in the last three laps, and Ferrari finished first and second.' },
	{ year: 2022, round: 21, name: 'São Paulo', circuit: 'interlagos', team: 'Mercedes', cars: 'RUS,HAM', t: 5470, line: 'Russell’s first win, with Hamilton 1.5 seconds behind him at the flag.' },
	{ year: 2021, round: 1, name: 'Bahrain', circuit: 'bahrain', team: 'Mercedes', cars: 'HAM,VER', t: 5143, line: 'Verstappen took the lead on lap 53, lost it on the same lap and finished 0.7 seconds behind.' },
];

/** Moments that play by themselves: a few minutes of a real race, about half a minute here. */
export const CLIPS = {
	spain: {
		year: 2021, round: 4, name: 'Spanish Grand Prix', circuit: 'catalunya',
		from: 4862, to: 5046, speed: 5, cars: ['HAM', 'VER'],
		title: 'Nine laps to go, and Hamilton can see him',
		line: 'He gave up second place for fresh tyres on lap 42. This is what it bought him.',
	},
	abuDhabi: {
		year: 2021, round: 22, name: 'Abu Dhabi Grand Prix', circuit: 'yas_marina',
		from: 5318, to: 5424, speed: 3, cars: ['VER', 'HAM'],
		title: 'One lap for the championship',
		line: 'Level on points before the race. The safety car goes in, and Verstappen has the fresher tyres.',
	},
};
