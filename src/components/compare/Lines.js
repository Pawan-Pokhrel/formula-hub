'use client';

import LineChart from '@/components/ui/chart/LineChart';

/** The line chart for a server page, which can send words but not functions. */
export default function Lines({ titles, places = false, ...props }) {
	return <LineChart {...props} flip={places} yLabel={places ? (value) => `P${value}` : undefined} xTitle={titles ? (x) => titles[x] ?? String(x) : undefined} />;
}
