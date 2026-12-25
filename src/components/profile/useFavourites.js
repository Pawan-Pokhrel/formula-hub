'use client';

import { getMyFavorites, updateMyFavorites } from '@/lib/api/preferencesApi';
import { useFavoriteSaver } from '@/lib/favorites/useFavoriteSaver';
import { getTeamName } from '@/lib/teams';
import { useCallback, useEffect, useState } from 'react';
import { useAsk } from './SessionGuard';

/** The account's favourites. Every change is saved a moment later; a failure says so. */
export function useFavourites() {
	const ask = useAsk();
	const save = useCallback((favourites) => ask(() => updateMyFavorites(favourites)), [ask]);
	const { saveFavorites, setFavoritesLoaded, saving } = useFavoriteSaver(save);
	const [favourites, setFavourites] = useState({ status: 'loading', drivers: [], teams: [] });
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let gone = false;
		ask(getMyFavorites).then(
			({ favoriteDrivers, favoriteTeams }) => {
				if (gone) return;
				setFavoritesLoaded(true);
				const teams = [...new Set(favoriteTeams.map((name) => getTeamName(name)))];
				setFavourites({ status: 'ready', drivers: favoriteDrivers, teams });
			},
			(error) => !gone && setFavourites({ status: 'failed', drivers: [], teams: [], error })
		);
		return () => {
			gone = true;
		};
	}, [ask, attempt, setFavoritesLoaded]);

	return {
		favourites,
		saving,
		change({ drivers, teams }) {
			setFavourites({ status: 'ready', drivers, teams });
			saveFavorites({ favoriteDrivers: drivers, favoriteTeams: teams });
		},
		retry() {
			setFavourites({ status: 'loading', drivers: [], teams: [] });
			setAttempt((n) => n + 1);
		},
	};
}
