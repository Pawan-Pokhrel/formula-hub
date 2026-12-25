'use client';

import Button from '@/components/ui/Button';
import authApi from '@/lib/api/authApi';
import { onlyDigits, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useAuth } from '@/providers/AuthProvider';
import { AuthTitle } from './AuthStage';
import CodeInput from './CodeInput';
import FormError from './FormError';
import ResendCode from './ResendCode';

/** The last step of a new account. The password proves the code and the account belong together. */
export default function VerifyEmail({ email, password, sent, onBack, back }) {
	const { verifyEmail } = useAuth();
	const { form, errors, busy } = useForm({ code: rules.code }, ({ code }) =>
		verifyEmail({ email, password, code: onlyDigits(code) })
	);
	return (
		<>
			<AuthTitle title="Check your email" moved>
				{sent ?
					<>
						We sent an email to <span className="font-semibold wrap-anywhere text-white">{email}</span>. Write the code from it
						here.
					</>
				:	<>
						Your details are saved, but the email to <span className="font-semibold wrap-anywhere text-white">{email}</span>{' '}
						couldn’t be sent. Ask for a new code below.
					</>
				}
			</AuthTitle>
			<form {...form} className="space-y-5">
				<CodeInput label="The 6-digit code" error={errors.code} whenFull={(node) => node.requestSubmit()} />
				<FormError>{errors.form}</FormError>
				<Button type="submit" look="red" busy={busy} className="w-full">
					Confirm and sign in
				</Button>
			</form>
			<div className="mt-5">
				<ResendCode sent={sent} send={() => authApi.resendCode(email)} />
			</div>
			<Button look="quiet" size="sm" onClick={onBack} className="mt-3 -ml-4">
				{back}
			</Button>
		</>
	);
}
