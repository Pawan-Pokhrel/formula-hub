'use client';

import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import { refusalCode, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useAuth } from '@/providers/AuthProvider';
import { useState } from 'react';
import AuthStage, { AuthTitle } from './AuthStage';
import FormError from './FormError';
import GoogleButton from './GoogleButton';
import OtherPage from './OtherPage';
import PasswordField from './PasswordField';
import ResetPassword from './ResetPassword';
import VerifyEmail from './VerifyEmail';

const CHECKS = { email: rules.email, password: rules.password };

function SignInForm({ email, moved, onForgot, onUnverified }) {
	const { login } = useAuth();
	const { form, errors, busy } = useForm(CHECKS, async (values) => {
		const typed = { email: values.email.trim(), password: values.password };
		try {
			await login(typed);
		} catch (error) {
			if (refusalCode(error) !== 'EMAIL_NOT_VERIFIED') throw error;
			onUnverified(typed);
		}
	});
	return (
		<>
			<AuthTitle title="Sign in" moved={moved}>
				Your favourites and what you opened last are waiting.
			</AuthTitle>
			<form {...form} className="space-y-5">
				<Field
					label="Email"
					name="email"
					type="email"
					autoComplete="username"
					autoCapitalize="none"
					defaultValue={email}
					error={errors.email}
				/>
				<div>
					<PasswordField error={errors.password} />
					<button
						type="button"
						onClick={(event) => onForgot(event.currentTarget.form.elements.email.value.trim())}
						className="mt-1 min-h-11 text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-red-200"
					>
						Forgot your password?
					</button>
				</div>
				<FormError>{errors.form}</FormError>
				<Button type="submit" look="red" busy={busy} className="h-12 w-full text-base">
					Sign in
				</Button>
			</form>
			<div className="mt-5 space-y-5">
				<GoogleButton />
			</div>
			<OtherPage question="New here?" href="/register">
				Create an account
			</OtherPage>
		</>
	);
}

export default function SignIn() {
	const [step, setStep] = useState({ name: 'form', email: '' });
	const back = (email) => setStep({ name: 'form', email, moved: true });
	return (
		<AuthStage>
			{step.name === 'form' && (
				<SignInForm
					email={step.email}
					moved={step.moved}
					onForgot={(email) => setStep({ name: 'reset', email })}
					onUnverified={(typed) => setStep({ name: 'verify', ...typed })}
				/>
			)}
			{step.name === 'reset' && <ResetPassword email={step.email} onBack={() => back(step.email)} />}
			{step.name === 'verify' && (
				<VerifyEmail email={step.email} password={step.password} sent onBack={() => back(step.email)} back="Back to sign in" />
			)}
		</AuthStage>
	);
}
