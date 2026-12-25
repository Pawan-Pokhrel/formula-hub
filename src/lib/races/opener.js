/**
 * The first race of the next season, for the winter: our data source lists a season only once it
 * has begun. From the calendar the FIA announced in September 2026; no start times yet, so the
 * site counts days and nothing finer. Replace it once a year, after the last race.
 */
export const OPENER = {
	year: 2027,
	name: 'Bahrain Grand Prix',
	circuit_id: 'bahrain',
	place: 'Sakhir',
	country: 'Bahrain',
	first_day: '2027-03-12',
	race_day: '2027-03-14',
	sprint: true,
};

const DAY_MS = 86_400_000;

/** Whole days from today, by the visitor's own calendar, to a date. */
export function daysUntil(day, now = new Date()) {
	const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	return Math.round((Date.parse(day) - today) / DAY_MS);
}

/** The opener while it is still ahead and belongs to the season after `over`. */
export const openerAfter = (over, now = Date.now()) => (over && OPENER.year === over.year + 1 && now < Date.parse(OPENER.race_day) + DAY_MS ? OPENER : null);
