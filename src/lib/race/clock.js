/**
 * The race clock, outside React. The map reads `time` every frame; everything else listens for
 * whole seconds, at most ten times a real second, however fast the race runs.
 */
export const SPEEDS = [1, 2, 5, 10, 20, 50];
const TELL_EVERY_MS = 100;

export function createClock({ end, isLoaded = () => true, now = () => performance.now(), frame = requestAnimationFrame, cancel = cancelAnimationFrame }) {
	const listeners = new Set();
	const painters = new Set();
	let state = { second: 0, playing: false, speed: 1, waiting: false, started: false, seeks: 0 };
	let time = 0;
	let stopAt = null;
	let last = 0;
	let told = 0;
	let handle = null;

	const tell = (change) => {
		state = { ...state, second: Math.floor(time), ...change };
		told = now();
		for (const listener of listeners) listener();
	};
	const paint = () => {
		for (const painter of painters) painter(time);
	};

	function step() {
		handle = null;
		if (!state.playing) return;
		const at = now();
		const passed = Math.min(0.25, (at - last) / 1000); // a tab that slept doesn't jump
		last = at;
		const next = time + passed * state.speed;
		const waiting = !isLoaded(Math.min(end, Math.floor(next) + 1));
		if (!waiting) time = Math.min(next, stopAt ?? end, end);
		const done = time >= end || (stopAt !== null && time >= stopAt);
		if (done) {
			stopAt = null;
			tell({ playing: false, waiting: false });
		} else if (waiting !== state.waiting || (Math.floor(time) !== state.second && at - told >= TELL_EVERY_MS)) tell({ waiting });
		paint();
		if (state.playing) handle = frame(step);
	}

	const clock = {
		get time() {
			return time;
		},
		get state() {
			return state;
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		/** Called with the exact time on every frame, and after a seek. */
		onPaint(painter) {
			painters.add(painter);
			return () => painters.delete(painter);
		},
		paint,
		play({ until = null } = {}) {
			if (time >= end) time = 0;
			stopAt = until;
			last = now();
			tell({ playing: true, started: true });
			if (handle === null) handle = frame(step);
		},
		pause() {
			if (handle !== null) cancel(handle);
			handle = null;
			tell({ playing: false, waiting: false });
			paint();
		},
		toggle() {
			if (state.playing) clock.pause();
			else clock.play();
		},
		seek(to) {
			time = Math.max(0, Math.min(end, Number(to) || 0));
			stopAt = null;
			tell({ seeks: state.seeks + 1, waiting: !isLoaded(Math.floor(time)) });
			paint();
		},
		setSpeed(speed) {
			tell({ speed });
		},
		faster: () => clock.setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(state.speed) + 1)]),
		slower: () => clock.setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(state.speed) - 1)]),
		stop() {
			if (handle !== null) cancel(handle);
			handle = null;
			state = { ...state, playing: false };
		},
	};
	return clock;
}
