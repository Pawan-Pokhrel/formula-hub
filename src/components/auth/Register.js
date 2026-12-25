'use client';

import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import authApi from '@/lib/api/authApi';
import { PASSWORD_RULE, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useState } from 'react';
import AuthStage, { AuthTitle } from './AuthStage';
import FormError from './FormError';
import GoogleButton from './GoogleButton';
import OtherPage from './OtherPage';
import PasswordField from './PasswordField';
import VerifyEmail from './VerifyEmail';

const CHECKS = { fullName: rules.name, email: rules.email, password: rules.newPassword };

function NewTab({ href, children }) {
	return (
		<a href={href} target="_blank" rel="noopener" className="font-medium text-white underline underline-offset-2">
			{children}
			<span className="sr-only"> (opens in a new tab)</span>
		</a>
	);
}

function Details({ typed, onSaved }) {
	const { form, errors, busy } = useForm(CHECKS, async ({ fullName, email, password }) => {
		const details = { fullName: fullName.trim(), email: email.trim(), password };
		const answer = await authApi.register(details);
		onSaved({ ...details, sent: answer.emailSent });
	});
	return (
		<>
			<AuthTitle title="Create your account" moved={Boolean(typed)}>
				Free. It keeps your favourites and what you opened, on every device.
			</AuthTitle>
			<form {...form} className="space-y-5">
				<Field label="Name" name="fullName" autoComplete="name" maxLength={100} defaultValue={typed?.fullName} error={errors.fullName} />
				<Field
					label="Email"
					name="email"
					type="email"
					autoComplete="username"
					autoCapitalize="none"
					defaultValue={typed?.email}
					error={errors.email}
				/>
				<PasswordField
					autoComplete="new-password"
					defaultValue={typed?.password}
					hint={errors.password === PASSWORD_RULE ? undefined : PASSWORD_RULE}
					error={errors.password}
				/>
				<FormError>{errors.form}</FormError>
				<Button type="submit" look="red" busy={busy} className="h-12 w-full text-base">
					Create account
				</Button>
				<p className="text-center text-[13px] text-text-2">
					By creating an account you accept the <NewTab href="/terms">terms</NewTab>. The{' '}
					<NewTab href="/privacy">privacy page</NewTab> says what we store.
				</p>
			</form>
			<div className="mt-5 space-y-5">
				<GoogleButton />
			</div>
			<OtherPage question="Already have an account?" href="/login">
				Sign in
			</OtherPage>
		</>
	);
}

export default function Register() {
	const [typed, setTyped] = useState(null);
	const [step, setStep] = useState('details');
	return (
		<AuthStage>
			{step === 'details' ?
				<Details
					typed={typed}
					onSaved={(details) => {
						setTyped(details);
						setStep('code');
					}}
				/>
			:	<VerifyEmail email={typed.email} password={typed.password} sent={typed.sent} onBack={() => setStep('details')} back="Change my details" />}
		</AuthStage>
	);
}
