'use client';

import { useState } from 'react';
import { findProblems, serverProblems } from './rules';

/** To the first field with a problem; for a general one, to the field most likely to blame. */
function goToProblem(form, problems) {
	const fields = [...form.elements].filter((field) => field.name);
	const field = fields.find(({ name }) => problems[name]) ?? fields.find(({ type }) => type === 'password') ?? fields[0];
	field?.focus();
}

/**
 * A form whose fields keep their own text, so autofill and anything typed before the page woke up
 * count. `checks` is { field: rule }; `send(values)` may throw what the server said.
 * Spread `form` on the <form>, and give each field `error={errors.<name>}`.
 */
export function useForm(checks, send) {
	const [errors, setErrors] = useState({});
	const [busy, setBusy] = useState(false);

	const onSubmit = async (event) => {
		event.preventDefault();
		if (busy) return;
		const form = event.currentTarget;
		const refuse = (problems) => {
			setErrors(problems);
			// The fields are locked while sending; they open with the next paint.
			requestAnimationFrame(() => goToProblem(form, problems));
		};
		const values = Object.fromEntries(new FormData(form));
		const problems = findProblems(checks, values);
		if (Object.keys(problems).length) {
			refuse(problems);
			return;
		}
		setErrors({});
		setBusy(true);
		const refused = await send(values).then(() => null, (error) => error);
		setBusy(false);
		if (refused) refuse(serverProblems(refused, Object.keys(checks)));
	};
	const onInput = ({ target }) => {
		if (errors[target.name] || errors.form) setErrors(({ [target.name]: _fixed, form: _form, ...rest }) => rest);
	};

	return {
		errors,
		busy,
		// Without scripts a form is sent the plain way; POST keeps a password out of the address.
		form: { method: 'post', noValidate: true, onSubmit, onInput },
	};
}
