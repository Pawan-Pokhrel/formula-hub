/**
 * Draws the race map. Two canvases: the circuit with its flags, drawn again only when those
 * change, and the cars, drawn when the clock moves. Glows and name plates are painted once
 * and copied, because drawing a shadow for twenty cars on every frame is what makes maps slow.
 */
import { contrast, toRgb } from '../color.js';
import { placeAt } from './race.js';

/** Seconds after an incident during which its callout shows on its own. */
const FRESH_SEC = 15;

const FLAG_PAINT = { Red: '#ff2b2b', SC: '#ff9f1a', VSC: '#ff9f1a', DoubleYellow: '#ffd400', Yellow: '#ffd400' };
const GOLD = '#ffcf40';
const ZOOM = 3.4;
const WORTH_TURNING = 1.12;
const CAMERA_MS = 260;
const INCIDENT = { retired: 'Out', retired_pits: 'Out in the pits', stopped: 'Stopped' };

const dark = (hex) => contrast(toRgb(hex), [255, 255, 255]) < 2.6;

export function createPainter({ back, front, race, faces, font, onHits }) {
	const under = back.getContext('2d');
	const over = front.getContext('2d');
	const sprites = new Map();
	const slots = new Map(); // where each car's label was, so it doesn't jump about
	const at = {};
	let size = { width: 0, height: 0, ratio: 1 };
	let base = { scale: 1, x: 0, y: 0 };
	let view = base;
	let underKey = '';
	let look = { car: null, battle: null, follow: false, calm: false, turn: false, insets: { top: 24, right: 24, bottom: 24, left: 24 } };
	let camera = null;
	let settling = null;

	const upright = race.track.x.map((x, i) => [x / 10_000, 1 - race.track.y[i] / 10_000]);
	let turned = { cos: 1, sin: 0 };
	let outline, points, limits;

	/** A place on the circuit, turned the way the map is. */
	const turn = (x, y, { cos, sin } = turned) => [x * cos - y * sin, x * sin + y * cos];
	const limitsOf = (list) => list.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [9, 9, -9, -9]);
	const toView = (x, y) => {
		const [a, b] = turn(x, 1 - y);
		return [a * view.scale + view.x, b * view.scale + view.y];
	};

	/**
	 * Turns the circuit so it fills the room it has, as the maps on TV do: a tall one in a wide
	 * window would else be a third of the size. It stays upright unless turning gains a lot. Only
	 * the size of the window counts, so opening a panel never turns the map.
	 */
	function orient() {
		const fits = (way) => {
			const [left, top, right, bottom] = limitsOf(upright.map(([x, y]) => turn(x, y, way)));
			return Math.min(Math.max(60, size.width - 120) / (right - left), Math.max(60, size.height - 120) / (bottom - top));
		};
		turned = { cos: 1, sin: 0 };
		let best = fits(turned) * WORTH_TURNING;
		for (let degrees = 15; look.turn && size.width && degrees < 180; degrees += 15) {
			const angle = ((degrees > 90 ? degrees - 180 : degrees) * Math.PI) / 180;
			const way = { cos: Math.cos(angle), sin: Math.sin(angle) };
			if (fits(way) > best) [best, turned] = [fits(way), way];
		}
		points = upright.map(([x, y]) => turn(x, y));
		limits = limitsOf(points);
		outline = new Path2D();
		points.forEach(([x, y], i) => (i ? outline.lineTo(x, y) : outline.moveTo(x, y)));
		outline.closePath();
	}

	function fit() {
		const [left, top, right, bottom] = limits;
		const { insets } = look;
		const width = Math.max(60, size.width - insets.left - insets.right);
		const height = Math.max(60, size.height - insets.top - insets.bottom);
		const scale = Math.min(width / (right - left), height / (bottom - top));
		base = {
			scale,
			x: insets.left + (width - (right - left) * scale) / 2 - left * scale,
			y: insets.top + (height - (bottom - top) * scale) / 2 - top * scale,
		};
	}

	/** Where the camera wants to be: the whole circuit, or close behind the chosen car. */
	function aim(time) {
		if (!look.follow || !look.car || !placeAt(race, look.car, time, at)) return base;
		const scale = base.scale * ZOOM;
		const [x, y] = turn(at.x, 1 - at.y);
		const { insets } = look;
		return { scale, x: (size.width + insets.left - insets.right) / 2 - x * scale, y: size.height / 2 - y * scale };
	}

	function moveCamera(time) {
		const wanted = aim(time);
		const now = performance.now();
		if (look.calm || !camera) {
			view = wanted;
			camera = { at: now };
			return false;
		}
		const share = 1 - Math.exp(-Math.min(100, now - camera.at) / CAMERA_MS);
		camera.at = now;
		const near = Math.abs(wanted.scale - view.scale) < base.scale * 0.004 && Math.hypot(wanted.x - view.x, wanted.y - view.y) < 0.6;
		view = near ? wanted : { scale: view.scale + (wanted.scale - view.scale) * share, x: view.x + (wanted.x - view.x) * share, y: view.y + (wanted.y - view.y) * share };
		return !near;
	}

	function sprite(key, width, height, paint) {
		const id = `${key}@${size.ratio}`;
		if (!sprites.has(id)) {
			const canvas = document.createElement('canvas');
			canvas.width = Math.ceil(width * size.ratio);
			canvas.height = Math.ceil(height * size.ratio);
			const pen = canvas.getContext('2d');
			pen.scale(size.ratio, size.ratio);
			paint(pen);
			sprites.set(id, { canvas, width, height });
		}
		return sprites.get(id);
	}
	const stamp = (pen, { canvas, width, height }, x, y) => pen.drawImage(canvas, Math.round((x - width / 2) * 2) / 2, Math.round((y - height / 2) * 2) / 2, width, height);

	const dot = (color, radius, glow, edge) =>
		sprite(`dot ${color} ${radius} ${glow} ${edge}`, (radius + glow) * 2 + 4, (radius + glow) * 2 + 4, (pen) => {
			const middle = radius + glow + 2;
			const light = pen.createRadialGradient(middle, middle, radius * 0.6, middle, middle, radius + glow);
			const [r, g, b] = toRgb(color);
			light.addColorStop(0, `rgb(${r} ${g} ${b} / 0.75)`);
			light.addColorStop(1, `rgb(${r} ${g} ${b} / 0)`);
			pen.fillStyle = light;
			pen.fillRect(0, 0, middle * 2, middle * 2);
			pen.beginPath();
			pen.arc(middle, middle, radius, 0, 7);
			pen.fillStyle = color;
			pen.fill();
			pen.strokeStyle = edge;
			pen.lineWidth = 1.75;
			pen.stroke();
		});

	const measure = (text, weight, points_) => {
		over.font = `${weight} ${points_}px ${font}`;
		return over.measureText(text).width;
	};

	const plate = (text, color, { gold = false, large = false } = {}) => {
		const type = large ? 14 : 12;
		const width = measure(text, 700, type) + (large ? 18 : 14);
		const height = large ? 24 : 20;
		return sprite(`plate ${text} ${color} ${gold} ${large}`, width + 4, height + 4, (pen) => {
			pen.beginPath();
			pen.roundRect(2, 2, width, height, 6);
			pen.fillStyle = gold ? GOLD : color;
			pen.fill();
			pen.strokeStyle = 'rgb(0 0 0 / 0.55)';
			pen.lineWidth = 1;
			pen.stroke();
			pen.font = `700 ${type}px ${font}`;
			pen.fillStyle = gold || dark(color) ? '#08080a' : '#fff';
			pen.textAlign = 'center';
			pen.textBaseline = 'middle';
			pen.fillText(text, width / 2 + 2, height / 2 + 2.5);
		});
	};

	const code = (text) => {
		const width = measure(text, 600, 12) + 8;
		return sprite(`code ${text}`, width, 18, (pen) => {
			pen.font = `600 12px ${font}`;
			pen.textAlign = 'center';
			pen.textBaseline = 'middle';
			pen.lineJoin = 'round';
			pen.strokeStyle = 'rgb(0 0 0 / 0.85)';
			pen.lineWidth = 4;
			pen.strokeText(text, width / 2, 9.5);
			pen.fillStyle = 'rgb(255 255 255 / 0.92)';
			pen.fillText(text, width / 2, 9.5);
		});
	};

	const face = (car, color) => {
		const image = faces?.[car];
		if (!image?.complete || !image.naturalWidth) return null;
		return sprite(`face ${car}`, 46, 46, (pen) => {
			pen.beginPath();
			pen.arc(23, 23, 21, 0, 7);
			pen.fillStyle = color;
			pen.fill();
			pen.save();
			pen.beginPath();
			pen.arc(23, 23, 18.5, 0, 7);
			pen.clip();
			pen.drawImage(image, 4.5, 4.5, 37, 37);
			pen.restore();
			pen.beginPath();
			pen.arc(23, 23, 18.5, 0, 7);
			pen.strokeStyle = 'rgb(255 255 255 / 0.7)';
			pen.lineWidth = 1.5;
			pen.stroke();
		});
	};

	function drawCircuit(flags) {
		const road = Math.max(9, Math.min(17, base.scale * 0.02)) * (view.scale / base.scale) ** 0.55;
		under.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
		under.clearRect(0, 0, size.width, size.height);
		under.save();
		under.translate(view.x, view.y);
		under.scale(view.scale, view.scale);
		under.lineJoin = 'round';
		under.lineCap = 'round';
		const line = (width, color) => {
			under.lineWidth = width / view.scale;
			under.strokeStyle = color;
			under.stroke(outline);
		};
		line(road + 22, 'rgb(255 255 255 / 0.028)');
		line(road + 8, 'rgb(255 255 255 / 0.04)');
		line(road + 3, '#5a5a63');
		line(road, '#26262b');
		under.setLineDash([7 / view.scale, 9 / view.scale]);
		line(1, 'rgb(255 255 255 / 0.12)');
		under.setLineDash([]);

		const last = points.length - 1;
		for (const flag of [...flags].reverse()) {
			// Without a known place a coloured stretch of track would be a guess.
			if (flag.sector_start === null || flag.sector_start === undefined) continue;
			const from = Math.max(0, Math.floor(flag.sector_start * last));
			const to = Math.min(last, Math.ceil((flag.sector_end ?? 1) * last));
			under.beginPath();
			for (let i = from; i <= to; i++) under.lineTo(points[i][0], points[i][1]);
			if (from === 0 && to === last) under.closePath();
			const color = FLAG_PAINT[flag.type];
			for (const [width, alpha] of [[road + 20, 0.16], [road + 9, 0.3], [road - 1, 0.92]]) {
				under.globalAlpha = alpha;
				under.lineWidth = width / view.scale;
				under.strokeStyle = color;
				under.stroke();
			}
			under.globalAlpha = 1;
		}
		under.restore();

		// The line, chequered, across the road.
		const [a, b] = [points[last - 1] ?? points[0], points[1]];
		under.save();
		under.translate(points[0][0] * view.scale + view.x, points[0][1] * view.scale + view.y);
		under.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
		const cell = (road + 6) / 6;
		for (let row = 0; row < 6; row++) {
			for (let column = 0; column < 2; column++) {
				under.fillStyle = (row + column) % 2 ? '#fff' : '#0b0b0d';
				under.fillRect((column - 1) * cell, (row - 3) * cell, cell, cell);
			}
		}
		under.restore();
	}

	/** Tries above, below, right and left of a car, starting where its label was before. */
	function findSpot(car, x, y, label, gap, taken, always) {
		const spots = [
			[x, y - gap - label.height / 2],
			[x, y + gap + label.height / 2],
			[x + gap + label.width / 2, y],
			[x - gap - label.width / 2, y],
		];
		const first = slots.get(car) ?? 0;
		for (const i of [first, 0, 1, 2, 3]) {
			const [sx, sy] = spots[i];
			const box = [sx - label.width / 2, sy - label.height / 2, sx + label.width / 2, sy + label.height / 2];
			if (taken.every(([l, t, r, b]) => box[2] <= l || box[0] >= r || box[3] <= t || box[1] >= b)) {
				slots.set(car, i);
				taken.push(box);
				return [sx, sy];
			}
		}
		return always ? spots[first] : null;
	}

	let taken = [];

	function drawCars(time) {
		const board = race.board(Math.min(Math.floor(time), race.end));
		if (!board) return [];
		const { car: chosen, battle } = look;
		const fighting = new Set(battle?.drivers);
		const hits = [];
		const spots = new Map();
		const rank = (row) => (row.id === chosen ? 0 : row.position === 1 ? 1 : fighting.has(row.id) ? 2 : 3);
		const rows = board.filter((row) => row.active).sort((a, b) => rank(a) - rank(b) || a.position - b.position);
		for (const row of rows) {
			if (placeAt(race, row.id, time, at)) spots.set(row.id, toView(at.x, at.y));
		}

		if (fighting.size > 1) {
			over.beginPath();
			for (const id of battle.drivers) if (spots.has(id)) over.lineTo(...spots.get(id));
			over.strokeStyle = 'rgb(255 90 82 / 0.9)';
			over.lineWidth = 2;
			over.setLineDash([6, 5]);
			over.stroke();
			over.setLineDash([]);
		}

		// Dots first, back to front, then the labels, the most important first.
		for (const row of [...rows].reverse()) {
			if (!spots.has(row.id)) continue;
			const [x, y] = spots.get(row.id);
			const order = rank(row);
			const { color } = race.drivers[row.id];
			over.globalAlpha = row.finished && order ? 0.55 : chosen && order === 3 ? 0.75 : 1;
			if (row.position === 1 && order <= 1) {
				over.beginPath();
				over.arc(x, y, order ? 11 : 13, 0, 7);
				over.strokeStyle = GOLD;
				over.lineWidth = 2;
				over.stroke();
			}
			stamp(over, order === 0 ? dot(color, 9, 15, '#fff') : order < 3 ? dot(color, 7, 11, 'rgb(255 255 255 / 0.85)') : dot(color, 5.5, 7, 'rgb(255 255 255 / 0.55)'), x, y);
			hits.push({ car: row.id, x, y });
		}
		over.globalAlpha = 1;

		taken = [...spots.values()].map(([x, y]) => [x - 5, y - 5, x + 5, y + 5]);
		for (const row of rows) {
			if (!spots.has(row.id)) continue;
			const [x, y] = spots.get(row.id);
			const order = rank(row);
			const { color } = race.drivers[row.id];
			const label = order < 3 ? plate(`${row.position} ${row.id}`, color, { gold: row.position === 1, large: order === 0 }) : code(row.id);
			const spot = findSpot(row.id, x, y, label, order === 0 ? 14 : order < 3 ? 12 : 7, taken, order < 3);
			if (!spot) continue;
			over.globalAlpha = row.finished && order ? 0.55 : 1;
			stamp(over, label, ...spot);
			const picture = order === 0 && face(row.id, color);
			if (picture) stamp(over, picture, spot[0], spot[1] + (spot[1] <= y ? -1 : 1) * (label.height / 2 + 24));
			over.globalAlpha = 1;
		}
		return hits;
	}

	function drawIncidents(time) {
		const hits = [];
		for (const one of race.incidents) {
			const stopped = one.kind === 'stopped';
			if (time < one.t || (stopped && time > one.until + 3)) continue;
			const [x, y] = toView(one.x, one.y);
			const fresh = time - one.t < FRESH_SEC;
			const chosen = one.car === look.car;
			const paint = stopped ? '#ffb020' : '#ff4b45';
			if (fresh || stopped) {
				const phase = (time * 0.7) % 1;
				over.globalAlpha = 1 - phase;
				over.beginPath();
				over.arc(x, y, 10 + phase * 18, 0, 7);
				over.strokeStyle = paint;
				over.lineWidth = 2;
				over.stroke();
				over.globalAlpha = 1;
			}
			if (!stopped) {
				over.beginPath();
				over.arc(x, y, 8, 0, 7);
				over.fillStyle = '#0a0a0c';
				over.fill();
				over.strokeStyle = race.drivers[one.car].color;
				over.lineWidth = 2;
				over.stroke();
				over.beginPath();
				for (const side of [1, -1]) {
					over.moveTo(x - 3.5, y - 3.5 * side);
					over.lineTo(x + 3.5, y + 3.5 * side);
				}
				over.strokeStyle = paint;
				over.stroke();
			}
			hits.push({ car: one.car, x, y });
			if (fresh || chosen) drawCard(one, x, y, paint, stopped);
			else if (!stopped) {
				// Its name gives way to the cars still racing.
				const label = code(one.car);
				const spot = findSpot(`out ${one.car}`, x, y, label, 10, taken, false);
				if (spot) stamp(over, label, ...spot);
			}
		}
		return hits;
	}

	/** A small card beside an incident: who, what and why. */
	function drawCard(one, x, y, paint, stopped) {
		const driver = race.drivers[one.car];
		const detail = one.reason || (stopped ? 'Standing still' : driver.team);
		const width = Math.max(150, measure(driver.surname, 700, 15) + 40, measure(detail, 500, 12) + 30);
		const card = sprite(`card ${one.id}`, width + 4, 66, (pen) => {
			pen.beginPath();
			pen.roundRect(2, 2, width, 62, 10);
			pen.fillStyle = 'rgb(8 8 10 / 0.94)';
			pen.fill();
			pen.strokeStyle = 'rgb(255 255 255 / 0.2)';
			pen.stroke();
			pen.beginPath();
			pen.roundRect(2, 2, 5, 62, [10, 0, 0, 10]);
			pen.fillStyle = driver.color;
			pen.fill();
			pen.textBaseline = 'middle';
			pen.font = `700 12px ${font}`;
			pen.fillStyle = paint;
			pen.fillText(`${INCIDENT[one.kind] ?? 'Out'}, lap ${one.lap}`, 17, 16);
			pen.font = `700 15px ${font}`;
			pen.fillStyle = '#fff';
			pen.fillText(driver.surname, 17, 34);
			pen.font = `500 12px ${font}`;
			pen.fillStyle = 'rgb(255 255 255 / 0.72)';
			pen.fillText(detail, 17, 51);
		});
		const right = x < size.width * 0.55;
		const middleX = Math.max(card.width / 2 + 6, Math.min(size.width - card.width / 2 - 6, x + (right ? 1 : -1) * (22 + card.width / 2)));
		// Below the buttons at the top of the map.
		const middleY = Math.min(size.height - 40, Math.max(look.insets.top + 33, y - 46));
		over.beginPath();
		over.moveTo(x, y);
		over.lineTo(middleX + (right ? -1 : 1) * (card.width / 2 - 3), middleY);
		over.strokeStyle = paint;
		over.lineWidth = 1.5;
		over.stroke();
		stamp(over, card, middleX, middleY);
	}

	function draw(time) {
		if (!size.width) return;
		const moving = moveCamera(time);
		const flags = race.flagsAt(time);
		const key = `${view.scale.toFixed(3)} ${view.x.toFixed(1)} ${view.y.toFixed(1)} ${size.width} ${size.height} ${flags.map((flag) => flag.type + flag.from).join()}`;
		if (key !== underKey) {
			underKey = key;
			drawCircuit(flags);
		}
		over.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
		over.clearRect(0, 0, size.width, size.height);
		const cars = drawCars(time);
		onHits([...cars, ...drawIncidents(time)]);
		// The camera glides on while the race is paused, then drawing stops.
		if (moving && !settling) {
			settling = requestAnimationFrame(() => {
				settling = null;
				draw(lastTime);
			});
		}
	}
	let lastTime = 0;
	orient();

	return {
		draw(time) {
			lastTime = time;
			draw(time);
		},
		resize(width, height) {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			if (width === size.width && height === size.height && ratio === size.ratio) return;
			size = { width, height, ratio };
			for (const canvas of [back, front]) {
				canvas.width = Math.round(width * ratio);
				canvas.height = Math.round(height * ratio);
			}
			underKey = '';
			camera = null;
			orient();
			fit();
			draw(lastTime);
		},
		set(next) {
			const again = (next.turn ?? look.turn) !== look.turn;
			look = { ...look, ...next };
			if (again) orient();
			fit();
			draw(lastTime);
		},
		/** Pictures and fonts arrive late: paint the plates again with them. */
		refresh() {
			sprites.clear();
			draw(lastTime);
		},
		stop() {
			if (settling) cancelAnimationFrame(settling);
			settling = null;
		},
	};
}
