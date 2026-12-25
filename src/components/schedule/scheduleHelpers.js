export function parseRaceDateTime(dateValue, timeValue) {
	const candidates = [];

	if (dateValue) candidates.push(String(dateValue));
	if (timeValue && String(timeValue).includes('T'))
		candidates.push(String(timeValue));

	if (dateValue && timeValue && !String(timeValue).includes('T')) {
		const datePart =
			String(dateValue).includes('T') ?
				String(dateValue).split('T')[0]
			:	String(dateValue);
		const rawTime =
			String(timeValue).startsWith('T') ?
				String(timeValue).slice(1)
			:	String(timeValue);
		candidates.push(`${datePart}T${rawTime}`);
		if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(rawTime)) {
			candidates.push(`${datePart}T${rawTime}Z`);
		}
	}

	for (const candidate of candidates) {
		const parsed = new Date(candidate);
		if (!Number.isNaN(parsed.getTime())) return parsed;
	}

	return null;
}
