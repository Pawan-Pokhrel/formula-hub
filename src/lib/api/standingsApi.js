import api from './api';
import { withOurNames } from '@/lib/drivers';

export const getDriverStandings = async (year, options = {}) => {
	const refresh = options.refresh ? '?refresh=true' : '';
	const response = await api.get(`/standings/drivers/${year}${refresh}`);
	if (response.data.success) {
		return withOurNames(response.data.data, year);
	}
	throw new Error(response.data.message || 'Failed to fetch driver standings');
};

/** Every driver's finish, points so far and championship place after each round. */
export const getDriverRounds = async (year) => {
	const response = await api.get(`/standings/drivers/${year}/rounds`);
	return response.data.data || [];
};

export const getConstructorStandings = async (year, options = {}) => {
	const refresh = options.refresh ? '?refresh=true' : '';
	const response = await api.get(`/standings/constructors/${year}${refresh}`);
	if (response.data.success) {
		return withOurNames(response.data.data, year);
	}
	throw new Error(
		response.data.message || 'Failed to fetch constructor standings'
	);
};
