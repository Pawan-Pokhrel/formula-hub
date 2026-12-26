/**
 * Reads the packed replay the backend writes in app/services/replay_pack.py.
 *
 * A race is a JSON header and a few binary parts. A part holds, for each column and car, one
 * whole number a second: the difference from the second before, folded so small ones stay
 * small (0, -1, 1, -2, 2…), with all lowest bytes first. -1 means "no value".
 */
export const FORMAT = 1;

/** Room for the whole race, filled in as the parts arrive. */
export function emptyColumns(header) {
	const cells = header.cars.length * header.seconds;
	const room = { 1: Int16Array, 2: Int16Array, 3: Int32Array };
	return Object.fromEntries(header.columns.map(([name, , bytes]) => [name, new room[bytes](cells).fill(-1)]));
}

/** Which seconds a part covers. */
export function partRange(header, part) {
	return [header.parts[part], header.parts[part + 1] ?? header.seconds];
}

export const partOf = (header, second) => header.parts.findLastIndex((start) => start <= second);

export function decodePart(header, part, buffer, columns) {
	const bytes = new Uint8Array(buffer);
	const [from, to] = partRange(header, part);
	const length = to - from;
	const cars = header.cars.length;
	const cells = cars * length;
	const wanted = cells * header.columns.reduce((sum, [, , width]) => sum + width, 0);
	if (bytes.length !== wanted) throw new Error(`Part ${part} has ${bytes.length} bytes instead of ${wanted}.`);

	let at = 0;
	for (const [name, , width] of header.columns) {
		const out = columns[name];
		for (let car = 0; car < cars; car++) {
			let value = 0;
			for (let i = 0; i < length; i++) {
				const cell = at + car * length + i;
				let folded = bytes[cell];
				if (width > 1) folded += bytes[cell + cells] * 256;
				if (width > 2) folded += bytes[cell + 2 * cells] * 65536;
				value += folded % 2 ? -(folded + 1) / 2 : folded / 2;
				out[car * header.seconds + from + i] = value;
			}
		}
		at += cells * width;
	}
}
