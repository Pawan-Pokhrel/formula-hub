'use client';

import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import authApi from '@/lib/api/authApi';
import { onlyDigits, PASSWORD_RULE, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useAuth } from '@/providers/AuthProvider';
import { useState } from 'react';
import { AuthTitle } from './AuthStage';
import CodeInput from './CodeInput';
import FormError from './FormError';
import PasswordField from './PasswordField';
import ResendCode from './ResendCode';

function AskForCode({ email, onSent }) {
	const { form, errors, busy } = useForm({ email: rules.email }, async (values) => {
		const address = values.email.trim();
		await authApi.forgotPassword(address);
		onSent(address);
	});
	return (
		<>
			<AuthTitle title="Reset your password" moved>
				We’ll email you a code. With it you choose a new password.
			</AuthTitle>
			<form {...form} className="space-y-5">
				<Field label="Email" name="email" type="email" autoComplete="username" defaultValue={email} error={errors.email} />
				<FormError>{errors.form}</FormError>
				<Button type="submit" look="red" busy={busy} className="w-full">
					Email me a code
				</Button>
			</form>
		</>
	);
}

function ChoosePassword({ email }) {
	const { resetPassword } = useAuth();
	const { form, errors, busy } = useForm({ code: rules.code, newPassword: rules.newPassword }, ({ code, newPassword }) =>
		resetPassword({ email, code: onlyDigits(code), newPassword })
	);
	return (
		<>
			<AuthTitle title="Choose a new password" moved>
				If <span className="font-semibold wrap-anywhere text-white">{email}</span> has an account with a password, a code is on
				its way there.
			</AuthTitle>
			<form {...form} className="space-y-5">
				<CodeInput label="The 6-digit code" error={errors.code} />
				<input type="email" name="email" autoComplete="username" defaultValue={email} readOnly hidden />
				<PasswordField label="New password" name="newPassword" autoComplete="new-password" hint={PASSWORD_RULE} error={errors.newPassword} />
				<FormError>{errors.form}</FormError>
				<Button type="submit" look="red" busy={busy} className="w-full">
					Save and sign in
				</Button>
				<p className="text-[13px] text-text-2">This signs you out on every other device.</p>
			</form>
			<div className="mt-4">
				<ResendCode send={() => authApi.forgotPassword(email)} />
			</div>
		</>
	);
}

export default function ResetPassword({ email: first, onBack }) {
	const [email, setEmail] = useState(null);
	return (
		<>
			{email ?
				<ChoosePassword email={email} />
			:	<AskForCode email={first} onSent={setEmail} />}
			<Button look="quiet" size="sm" onClick={onBack} className="mt-3 -ml-4">
				Back to sign in
			</Button>
		</>
	);
}
