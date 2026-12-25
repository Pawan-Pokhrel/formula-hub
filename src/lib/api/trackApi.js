import api from './api';

/** The races this account has saved or prepared. */
export const getTrackSessions = async () => (await api.get('/track/sessions')).data.data;

/** Starts preparing a race nobody has watched yet. */
export const triggerGeneration = async (year, round) => (await api.post(`/track/session/${year}/${round}/generate`)).data?.data ?? { status: 'generating' };

export const getGenerationStatus = async (year, round) => (await api.get(`/track/session/${year}/${round}/status`)).data?.data ?? {};

export const toggleTrackFavorite = async (year, round) => (await api.post(`/track/session/${year}/${round}/favorite`)).data?.data ?? {};

/** The chance of a pass between any two cars. Neighbours come with the replay itself. */
export async function getOvertakeProbabilities(year, round, { lap, attackerDriver, targetDriver, signal }) {
	const { data } = await api.get(`/track/session/${year}/${round}/overtake-probabilities`, {
		params: { lap, attacker_driver: attackerDriver, target_driver: targetDriver },
		signal,
	});
	return data.data;
}
