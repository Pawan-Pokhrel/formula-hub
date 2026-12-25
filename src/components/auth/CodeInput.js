'use client';

import { CODE_LENGTH, onlyDigits } from '@/lib/auth/rules';
import { useId, useState } from 'react';

/**
 * The code from an email: one input, drawn as six cells. Being one input, pasting, autofill,
 * Backspace and screen readers work by themselves. `whenFull` hears about the sixth digit.
 */
export default function CodeInput({ label = 'Code', name = 'code', error, hint, whenFull, disabled = false }) {
	const id = useId();
	const [code, setCode] = useState('');
	const about = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;

	const onChange = ({ target }) => {
		const next = onlyDigits(target.value);
		setCode(next);
		// After this change is drawn, so the form sends the tidy digits.
		if (next.length === CODE_LENGTH && next !== code) setTimeout(() => whenFull?.(target.form));
	};
	// New digits go at the end, wherever the cells were clicked.
	const toEnd = ({ target }) => {
		if (target.selectionStart === target.selectionEnd) target.setSelectionRange(target.value.length, target.value.length);
	};

	return (
		<div>
			<label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/85">
				{label}
			</label>
			<div className="group relative">
				<input
					id={id}
					name={name}
					value={code}
					onChange={onChange}
					onSelect={toEnd}
					inputMode="numeric"
					autoComplete="one-time-code"
					disabled={disabled}
					aria-invalid={error ? true : undefined}
					aria-describedby={about}
					className="absolute inset-0 z-10 h-full w-full cursor-text rounded-xl text-base opacity-0"
				/>
				<div aria-hidden className="grid grid-cols-6 gap-2 sm:gap-2.5">
					{Array.from({ length: CODE_LENGTH }, (_, at) => {
						const next = at === Math.min(code.length, CODE_LENGTH - 1);
						return (
							<span
								key={at}
								className={`grid h-14 place-items-center rounded-xl border font-hero text-2xl font-black tabular-nums transition-colors sm:h-16 ${
									error ? 'border-red-400 bg-red-500/10'
									: code[at] ? 'border-red-500/60 bg-red-500/12'
									: 'border-white/16 bg-white/6'
								} ${next ? 'group-focus-within:border-white group-focus-within:shadow-[0_0_24px_rgba(225,6,0,0.55)]' : ''}`}
							>
								{code[at] ?? ''}
							</span>
						);
					})}
				</div>
			</div>
			{hint && (
				<p id={`${id}-hint`} className="mt-1.5 text-[13px] text-text-2">
					{hint}
				</p>
			)}
			{error && (
				<p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] font-medium text-red-300">
					{error}
				</p>
			)}
		</div>
	);
}
