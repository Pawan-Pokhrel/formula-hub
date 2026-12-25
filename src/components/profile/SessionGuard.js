'use client';

import FormError from '@/components/auth/FormError';
import GoogleButton from '@/components/auth/GoogleButton';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { endsSession } from '@/lib/errors/normalizeApiError';
import { useAuth } from '@/providers/AuthProvider';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Guard = createContext(null);

/**
 * `ask(request)` sends a request. When the session has ended it asks for the password on top of
 * the page and sends it again, so nothing typed is lost.
 */
export const useAsk = () => useContext(Guard);

function SignInAgain({ user, onDone }) {
	const { login } = useAuth();
	const { form, errors, busy } = useForm({ password: rules.password }, async ({ password }) => {
		await login({ email: user.email, password });
		onDone();
	});
	// Google may open somebody else's account; their page must not get this one's text.
	const sameOne = (now) => (now.id === user.id ? onDone() : window.location.reload());
	return (
		<div className="space-y-5">
			<p className="text-[15px] text-text-2">
				You were signed out. Sign in as <span className="font-semibold wrap-anywhere text-white">{user.email}</span> to carry on. What
				you typed is still here.
			</p>
			{!user.isGoogleAuth && (
				<form {...form} className="space-y-5">
					<input type="email" name="email" autoComplete="username" defaultValue={user.email} readOnly hidden />
					<PasswordField error={errors.password} />
					<FormError>{errors.form}</FormError>
					<Button type="submit" look="red" busy={busy} className="w-full">
						Sign in and carry on
					</Button>
				</form>
			)}
			{user.googleConnected && <GoogleButton onDone={sameOne} />}
		</div>
	);
}

export default function SessionGuard({ user, children }) {
	const [open, setOpen] = useState(false);
	const waiting = useRef([]);

	const ask = useCallback(async (request) => {
		try {
			return await request();
		} catch (error) {
			if (!endsSession(error)) throw error;
			const signedIn = await new Promise((settle) => {
				waiting.current.push(settle);
				setOpen(true);
			});
			if (signedIn) return request();
			throw new Error('You’re signed out, so this isn’t saved. Try again to sign in.', { cause: error });
		}
	}, []);
	const settle = (signedIn) => {
		setOpen(false);
		for (const go of waiting.current.splice(0)) go(signedIn);
	};

	return (
		<Guard.Provider value={ask}>
			{children}
			<Dialog open={open} onClose={() => settle(false)} title="Sign in again">
				<SignInAgain user={user} onDone={() => settle(true)} />
			</Dialog>
		</Guard.Provider>
	);
}
