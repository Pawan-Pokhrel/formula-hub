'use client';

import Field from '@/components/ui/Field';
import { useState } from 'react';

export default function PasswordField({ label = 'Password', name = 'password', autoComplete = 'current-password', ...props }) {
	const [shown, setShown] = useState(false);
	return (
		<Field
			label={label}
			name={name}
			type={shown ? 'text' : 'password'}
			autoComplete={autoComplete}
			autoCapitalize="none"
			spellCheck={false}
			maxLength={200}
			end={
				<button
					type="button"
					aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
					onClick={() => setShown(!shown)}
					className="h-11 rounded-lg px-3 text-[13px] font-semibold text-white/75 hover:text-white"
				>
					{shown ? 'Hide' : 'Show'}
				</button>
			}
			{...props}
		/>
	);
}
