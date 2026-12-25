/** Mixing for team colours. Colours come in as "#RRGGBB"; CSS gets "r g b" to use with alpha. */
import { NO_TEAM_COLOR } from './teams.js';

export function toRgb(hex) {
	const raw = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())?.[1] ?? NO_TEAM_COLOR.slice(1);
	return [0, 2, 4].map((at) => parseInt(raw.slice(at, at + 2), 16));
}

/** `amount` 0 keeps the colour, 1 gives `target` (0 black, 255 white). */
const mix = (rgb, target, amount) => rgb.map((v) => Math.round(v + (target - v) * amount));

const luminance = (rgb) =>
	rgb
		.map((v) => v / 255)
		.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
		.reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

export function contrast(a, b) {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + 0.05) / (dark + 0.05);
}

/** The team's colour, dark enough for white text of any size. */
export function textSide(rgb) {
	let amount = 0.3;
	// More than the 4.5 small text needs: the texture and the lamp lie over it and lighten it.
	while (contrast(mix(rgb, 0, amount), [255, 255, 255]) < 5.4 && amount < 0.9) amount += 0.02;
	return mix(rgb, 0, amount);
}

/** A version of the colour that reads as text or a thin line on black. */
export function onBlack(hex) {
	let rgb = toRgb(hex);
	while (contrast(rgb, [8, 8, 10]) < 4.5) rgb = mix(rgb, 255, 0.08);
	return `rgb(${rgb.join(' ')})`;
}

/** How much shade white text needs behind it: none on Red Bull's blue, most on Mercedes' teal. */
const shade = (rgb) => Number((Math.max(0, Math.min(1, (4.5 - contrast(rgb, [255, 255, 255])) / 1.5)) * 0.94).toFixed(2));

/** The variables every team surface is painted from. */
export function teamVars(hex) {
	const rgb = toRgb(hex);
	return {
		'--c': rgb.join(' '),
		'--l': mix(rgb, 255, 0.35).join(' '),
		'--d': mix(rgb, 0, 0.72).join(' '),
		'--t': textSide(rgb).join(' '),
		'--s': shade(rgb),
	};
}
