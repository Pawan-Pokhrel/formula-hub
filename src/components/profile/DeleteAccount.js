'use client';

import FormError from '@/components/auth/FormError';
import GoogleButton from '@/components/auth/GoogleButton';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import authApi from '@/lib/api/authApi';
import { refusalCode, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useAuth } from '@/providers/AuthProvider';
import { useState } from 'react';
import { useAsk } from './SessionGuard';

function Confirm({ user, onDeleted, onClose }) {
	const ask = useAsk();
	const [signInFirst, setSignInFirst] = useState(false);
	const checks = user.isGoogleAuth ? { email: rules.email } : { password: rules.password };
	const { form, errors, busy } = useForm(checks, async ({ password, email }) => {
		try {
			await ask(() => authApi.deleteAccount(user.isGoogleAuth ? { email: email.trim() } : { password }));
		} catch (error) {
			if (refusalCode(error) === 'SIGN_IN_AGAIN') setSignInFirst(true);
			throw error;
		}
		onDeleted();
	});
	return (
		<form {...form} className="space-y-5">
			<div className="text-[15px] text-text-2">
				<p>This deletes, at once and for good:</p>
				<ul className="mt-2 list-disc space-y-1 pl-5">
					<li>your name, email, username and photo</li>
					<li>your favourites and your activity</li>
					<li>every session, on every device</li>
				</ul>
			</div>
			{user.isGoogleAuth ?
				<Field
					label="Type your email to confirm"
					name="email"
					type="email"
					autoComplete="off"
					autoCapitalize="none"
					hint={user.email}
					error={errors.email}
				/>
			:	<>
					<input type="email" name="account" autoComplete="username" defaultValue={user.email} readOnly hidden />
					<PasswordField label="Your password" error={errors.password} />
				</>
			}
			<FormError>{errors.form}</FormError>
			{signInFirst && (
				<GoogleButton onDone={(now) => (now.id === user.id ? setSignInFirst(false) : window.location.reload())} />
			)}
			<div className="flex flex-wrap gap-3">
				<Button type="submit" look="danger" busy={busy}>
					Delete my account
				</Button>
				<Button onClick={onClose}>Keep my account</Button>
			</div>
		</form>
	);
}

export default function DeleteAccount({ user }) {
	const { forget } = useAuth();
	const [step, setStep] = useState(null);
	// A full load, so nothing of the account stays in memory.
	// eslint-disable-next-line @next/next/no-location-assign-relative-destination
	const goHome = () => window.location.assign('/');
	const close = () => (step === 'deleted' ? goHome() : setStep(null));
	return (
		<div className="rounded-[20px] border border-red-400/35 bg-[linear-gradient(100deg,rgb(120_8_5/0.4),rgb(20_8_10/0.7)_60%)] p-5 sm:p-7">
			<p className="max-w-2xl text-[15px] text-white/85">
				Everything we store about you goes with it: your details, photo, favourites and activity. We can’t bring it back.
			</p>
			<Button look="danger" className="mt-5" onClick={() => setStep('confirm')}>
				Delete my account
			</Button>
			<Dialog open={Boolean(step)} onClose={close} title={step === 'deleted' ? 'Your account is deleted' : 'Delete your account?'}>
				{step === 'deleted' ?
					<>
						<p role="status" className="text-[15px] text-text-2">
							Everything we stored about you is gone. You can still watch races and read everything that needs no account.
						</p>
						<Button look="red" className="mt-6" onClick={goHome}>
							Go to the home page
						</Button>
					</>
				:	<Confirm
						user={user}
						onClose={close}
						onDeleted={() => {
							forget();
							setStep('deleted');
						}}
					/>
				}
			</Dialog>
		</div>
	);
}
