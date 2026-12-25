import api from './api';
import { withOurNames } from '@/lib/drivers';

const SCHEDULE_CACHE_TTL_MS = 60 * 1000;
const scheduleCache = new Map();

function getCachedSchedule(year) {
	const key = String(year);
	const entry = scheduleCache.get(key);
	if (!entry) return null;
	if (Date.now() - entry.ts > SCHEDULE_CACHE_TTL_MS) {
		scheduleCache.delete(key);
		return null;
	}
	return entry.data;
}

function setCachedSchedule(year, data) {
	scheduleCache.set(String(year), { ts: Date.now(), data });
}

export const getSchedule = async (
	year,
	{ forceRefresh = false, signal } = {}
) => {
	if (!forceRefresh) {
		const cached = getCachedSchedule(year);
		if (cached) return cached;
	}

	const response = await api.get(`/schedule/${year}`, { signal });
	if (Array.isArray(response.data?.data)) {
		const schedule = withOurNames(response.data.data, year);
		setCachedSchedule(year, schedule);
		return schedule;
	}
	throw new Error(response.data.message || 'Failed to fetch schedule');
};

export const getLastRace = async () => {
	const response = await api.get('/schedule/current/last');
	if (response.data.success) {
		return withOurNames(response.data.data);
	}
	return null; // No last race found
};

export const getTelemetryHistoryEvents = async (year, limit = 24) => {
	const response = await api.get('/schedule/telemetry/history', {
		params: { year, limit },
	});
	if (response.data.success) {
		return Array.isArray(response.data.data) ? response.data.data : [];
	}
	return [];
};

export const getTelemetrySessionSnapshot = async ({
	year,
	round,
	session,
	signal,
}) => {
	const response = await api.get('/schedule/telemetry/session', {
		params: {
			year,
			round,
			session: session || undefined,
		},
		signal,
	});
	if (response.data.success) {
		return withOurNames(response.data.data, year);
	}
	return null;
};
