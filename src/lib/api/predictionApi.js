import api from './api';

/** Every next lap of a race as the model sees it: { laps: { HAM: { 6: 83.277 } }, evaluation }. */
export const getForecast = async (year, round, signal) => (await api.get(`/prediction/race/${year}/${round}`, { signal })).data.data;

/** One lap from numbers you typed. */
export const predictLapTime = async (inputs, signal) => (await api.post('/prediction/predict', inputs, { signal })).data.data;

let card = null;
/** How good each model is, on races it did not learn from. Asked for once. */
export const getScorecard = () =>
	(card ??= api.get('/models/scorecard').then(
		(answer) => answer.data.data,
		(error) => {
			card = null;
			throw error;
		}
	));
