import { FORMAT, partOf } from './decode.js';
import { createRace } from './race.js';

/** The packed races: our API, or any plain file host with the same folders. */
export const REPLAYS_URL = process.env.NEXT_PUBLIC_REPLAYS_URL || '/api/races';

const RETRY_MOST_MS = 30_000;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export const replayUrl = (year, round) => `${REPLAYS_URL}/${year}/${round}/replay.json`;
export const versionUrl = (year, round, version, name) => `${REPLAYS_URL}/${year}/${round}/${version}/${name}`;
const fileUrl = (race, name) => versionUrl(race.year, race.round, race.header.version, name);

async function get(url, signal, cache) {
	let response;
	try {
		response = await fetch(url, { signal, cache });
	} catch (cause) {
		if (signal?.aborted) throw cause;
		throw new Error('Check your connection and try again.', { cause });
	}
	if (!response.ok) {
		const error = new Error(response.status === 429 ? 'Too many requests. Wait a minute and try again.' : 'The server could not send this race.');
		error.status = response.status;
		throw error;
	}
	return response;
}

/**
 * The race with the minutes around `start` (a second, or a function that finds it in the race):
 * enough to play. `onPart` hears about the rest. `rest` fails when `signal` stops it, and with
 * status 404 when the race was packed again: the files of the version we have are gone then, and
 * loading it once more with `fresh` gets the new one.
 */
export async function loadRace(year, round, { signal, start = 0, onPart, fresh = false }) {
	const header = await (await get(replayUrl(year, round), signal, fresh ? 'reload' : undefined)).json();
	if (header.format !== FORMAT) throw new Error('This replay is newer than the page. Reload the page.');
	const race = createRace(header);
	const waiting = header.parts.map((_, i) => i);

	const load = async (part) => {
		race.add(part, await (await get(fileUrl(race, `${part}.bin`), signal)).arrayBuffer());
		waiting.splice(waiting.indexOf(part), 1);
		onPart?.();
	};
	let wanted = partOf(header, Math.min(typeof start === 'function' ? start(race) : start, header.seconds - 1));
	try {
		await load(wanted);
	} catch (error) {
		if (error.status !== 404 || fresh) throw error;
		return loadRace(year, round, { signal, start, onPart, fresh: true });
	}

	const rest = (async () => {
		let missed = 0;
		while (waiting.length) {
			const next = waiting.includes(wanted) ? wanted : (waiting.find((part) => part > wanted) ?? waiting[0]);
			try {
				await load(next);
				missed = 0;
			} catch (error) {
				if (signal?.aborted || error.status === 404) throw error;
				// A bad connection for a moment: ask again, each time a little later.
				await pause(Math.min(RETRY_MOST_MS, 1000 * 2 ** missed++));
			}
		}
	})();
	return {
		race,
		rest,
		/** Loads the part around this second before the others. */
		want(second) {
			wanted = partOf(header, second);
		},
	};
}

const once = new Map();
/** Sector times or speed traces, asked for by the pages that show them. */
export function raceFile(race, name) {
	const url = fileUrl(race, name);
	if (!once.has(url)) {
		const asked = get(url).then((response) => response.json());
		once.set(url, asked);
		asked.catch(() => once.delete(url));
	}
	return once.get(url);
}
