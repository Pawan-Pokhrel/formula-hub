/**
 * Short messages in the corner. `toast.success()`, `toast.error()` and `toast()` can be
 * called from anywhere; <Toaster /> in the layout shows them.
 */
const listeners = new Set();
let list = [];
let nextId = 1;

function update(next) {
	list = next;
	for (const tell of listeners) tell();
}

export function dismissToast(id) {
	update(list.filter((item) => item.id !== id));
}

function show(kind, message, { id = nextId++, duration = kind === 'error' ? 6000 : 3500 } = {}) {
	// The same words twice are one message that stays longer.
	const rest = list.filter((item) => item.id !== id && item.message !== message);
	update([...rest.slice(-2), { id, kind, message, duration }]);
	return id;
}

const toast = (message, options) => show('info', message, options);
toast.success = (message, options) => show('success', message, options);
toast.error = (message, options) => show('error', message, options);
toast.dismiss = dismissToast;

export const toastStore = {
	subscribe(tell) {
		listeners.add(tell);
		return () => listeners.delete(tell);
	},
	get: () => list,
};

export default toast;
