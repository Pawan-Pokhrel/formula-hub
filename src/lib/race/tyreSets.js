/**
 * The sets of tyres in a list of laps: { compound, from, to }. A set ends when the tyres change.
 * A drive through the pit lane doesn't end one, though the source counts a new stint there.
 */
export function tyreSets(rows) {
	const sets = [];
	let before = null;
	for (const row of rows) {
		const known = before && before.age !== null && before.age !== undefined && row.age !== null && row.age !== undefined;
		const same = before && before.compound === row.compound && (known ? row.age === before.age + row.lap - before.lap : row.stint === before.stint);
		if (same) sets.at(-1).to = row.lap;
		else sets.push({ compound: row.compound, from: row.lap, to: row.lap });
		before = row;
	}
	return sets;
}
