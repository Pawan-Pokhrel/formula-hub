/** What a form checks before it asks the server, and how the server's answer finds its field. */

// The server says the same: app/schemas/auth.py.
export const PASSWORD_RULE = 'Use 8 to 72 characters. A few words together are easy to remember and hard to guess.';
export const CODE_LENGTH = 6;

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const bytes = (text) => new TextEncoder().encode(text).length;

/** Each returns what to do about it, or undefined. */
export const rules = {
	name: (value) => (value.trim() ? undefined : 'Write your name.'),
	email(value) {
		if (!value.trim()) return 'Write your email.';
		return EMAIL.test(value.trim()) ? undefined : 'That email isn’t complete. It looks like name@example.com.';
	},
	password: (value) => (value ? undefined : 'Write your password.'),
	newPassword: (value) => ([...value].length >= 8 && bytes(value) <= 72 ? undefined : PASSWORD_RULE),
	code: (value) => (onlyDigits(value).length === CODE_LENGTH ? undefined : `The code has ${CODE_LENGTH} digits.`),
	username: (value) => ([1, 2].includes(value.trim().length) ? 'Use at least 3 characters, or leave it empty.' : undefined),
};

/** "123 456" and "Your code: 123456" both paste as the code. */
export const onlyDigits = (text) => String(text ?? '').replace(/\D/g, '').slice(0, CODE_LENGTH);

/** `checks` is { field: rule }. The problems found, by field; empty when all is well. */
export function findProblems(checks, values) {
	return Object.fromEntries(
		Object.entries(checks)
			.map(([field, rule]) => [field, rule?.(values[field] ?? '')])
			.filter(([, problem]) => problem)
	);
}

/** Puts a refused request beside the field it is about, or under `form` when it is about none. */
export function serverProblems(error, fields) {
	const detail = error?.response?.data?.detail;
	if (Array.isArray(detail)) {
		const found = {};
		for (const { loc, msg } of detail) {
			const field = loc?.at(-1);
			if (!fields.includes(field)) continue;
			found[field] ??= /email/i.test(field) ? rules.email('?') : msg;
		}
		return Object.keys(found).length ? found : { form: 'Something in the form isn’t right. Check it and try again.' };
	}
	if (detail?.message) return { [fields.includes(detail.field) ? detail.field : 'form']: detail.message };
	return { form: error?.message || 'Something went wrong. Please try again.' };
}

/** The server's reason for a refusal that the page can do something about. */
export const refusalCode = (error) => error?.response?.data?.detail?.code;
