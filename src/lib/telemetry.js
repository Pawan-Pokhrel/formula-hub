const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/**
 * The seasons, races and sessions to choose from, newest race first. Uses the session list
 * when there is one, and otherwise the calendar, which only knows the races themselves.
 */
export function listEvents(history, schedule, year, now = new Date()) {
	if (Array.isArray(history) && history.length) return history;

	return (Array.isArray(schedule) ? schedule : [])
		.filter((race) => new Date(race?.date || '') < now && Number(race?.round) > 0)
		.map((race) => ({
			year,
			round: Number(race.round),
			event: race.race_name || race.event || `Round ${race.round}`,
			country: race.circuit?.country || race.country || 'Unknown',
			location: race.circuit?.location || race.location || 'Unknown',
			race_date_utc: race.date,
			sessions: [
				{ name: 'Race', session_type: 'race', start_utc: race.date, status: 'completed' },
			],
		}))
		.sort((a, b) => b.round - a.round);
}

/** The session to open first: the race, or the latest one run if the race is still to come. */
export function defaultSession(event) {
	const sessions = Array.isArray(event?.sessions) ? event.sessions : [];
	const race = sessions.find((item) => same(item?.session_type, 'race') || same(item?.name, 'race'));
	return (race || sessions[sessions.length - 1])?.name || 'Race';
}

/** True when the server's answer is for exactly the race and session that were asked for. */
export function isAnswerFor(snapshot, { year, round, session }) {
	return (
		Number(snapshot?.event?.year) === Number(year) &&
		Number(snapshot?.event?.round) === Number(round) &&
		same(snapshot?.session?.name, session)
	);
}
