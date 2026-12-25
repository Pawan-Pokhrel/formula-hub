'use client';

import { useEffect, useState } from 'react';
import { fetchTeamOrder } from './teamOrder';
import { CURRENT_SEASON } from './teams';

const CACHE_KEY = `formulahub.team-order.v1.${CURRENT_SEASON}`;
const CACHE_MS = 30 * 60 * 1000;

let request = null;

function readCache() {
	try {
		const { order, savedAt } = JSON.parse(localStorage.getItem(CACHE_KEY));
		return Date.now() - savedAt < CACHE_MS ? order : null;
	} catch {
		return null;
	}
}

async function loadTeamOrder() {
	const cached = readCache();
	if (cached) return cached;
	const order = await fetchTeamOrder();
	if (order.length) {
		try {
			localStorage.setItem(CACHE_KEY, JSON.stringify({ order, savedAt: Date.now() }));
		} catch {
			// Private mode: the order is asked for again on the next visit.
		}
	} else {
		request = null; // ask again next time
	}
	return order;
}

/** Championship order for menus. Empty until it is known, and then teams are listed by name. */
export function useTeamOrder() {
	const [order, setOrder] = useState([]);
	useEffect(() => {
		let active = true;
		request ??= loadTeamOrder();
		request.then((loaded) => active && setOrder(loaded));
		return () => {
			active = false;
		};
	}, []);
	return order;
}
