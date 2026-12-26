import api from './api';

/**
 * Fetch the authenticated user's favorite drivers and teams.
 */
export const getMyFavorites = async () => {
	const { data } = await api.get('/users/me/favorites');
	if (data.success) return data.data;
	throw new Error(data.message || 'Failed to load favorites');
};

/**
 * Update the authenticated user's favorite drivers and teams.
 */
export const updateMyFavorites = async (payload) => {
	const { data } = await api.patch('/users/me/favorites', payload, { keepalive: true });
	if (data.success) return data.data;
	throw new Error(data.message || 'Failed to update favorites');
};

/** The blocks of the signed-in home page: { order, hidden }. */
export const getHomeLayout = async () => (await api.get('/users/me/home')).data.data;
export const saveHomeLayout = async (layout) => (await api.put('/users/me/home', layout, { keepalive: true })).data.data;
