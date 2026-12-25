import { useId } from 'react';

const BOX =
	'w-full rounded-xl border bg-white/6 px-4 text-base text-white placeholder:text-white/45 transition-colors hover:border-white/30 focus:border-white/50 focus:bg-white/9 disabled:opacity-60';

/**
 * A labelled input. The error sits under the field, is tied to it for screen readers and says
 * what to do. `end` is for a button inside the box, such as Show password.
 */
export default function Field({ label, hint, error, end, className = '', as: Input = 'input', id: given, ref, ...props }) {
	const made = useId();
	const id = given ?? made;
	const about = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
	return (
		<div className={`min-w-0 ${className}`}>
			<label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/85">
				{label}
			</label>
			<div className="relative">
				<Input
					ref={ref}
					id={id}
					aria-invalid={error ? true : undefined}
					aria-describedby={about}
					className={`${BOX} ${Input === 'textarea' ? 'min-h-28 py-3' : 'h-12'} ${end ? 'pr-20' : ''} ${error ? 'border-red-400' : 'border-white/14'}`}
					{...props}
				/>
				{end && <div className="absolute inset-y-0 right-1.5 flex items-center">{end}</div>}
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
