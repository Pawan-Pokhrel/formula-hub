import { currentImage } from '@/lib/images';
import api from './api';

// The first argument used to be the session. The browser sends that by itself now.

export const getHistory = async (_session, limit = 25) => {
	const { data } = await api.get('/users/me/history', { params: { limit } });
	const items = data?.data;
	return Array.isArray(items) ? items.map((item) => ({ ...item, image_url: currentImage(item.image_url) })) : [];
};

export const logActivity = async (_session, { activity_type, title, subtitle, image_url, color_hex, reference_url }) => {
	const { data } = await api.post('/users/me/history', { activity_type, title, subtitle, image_url, color_hex, reference_url });
	return data?.data;
};

export const deleteHistoryItem = (_session, itemId) => api.delete(`/users/me/history/${itemId}`);

export const clearHistory = async () => (await api.delete('/users/me/history')).data?.data;

const historyApi = { getHistory, logActivity, deleteHistoryItem, clearHistory };
export default historyApi;
