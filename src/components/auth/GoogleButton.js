'use client';

import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { refusalCode, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import { useAuth } from '@/providers/AuthProvider';
import { GoogleOAuthProvider, useGoogleLogin, useGoogleOAuth } from '@react-oauth/google';
import { useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import FormError from './FormError';
import PasswordField from './PasswordField';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** The email already has a password here: ask for it once, so nobody else can connect to it. */
function Connect({ email, credential, onDone }) {
	const { googleAuth } = useAuth();
	const { form, errors, busy } = useForm({ password: rules.password }, async ({ password }) => {
		onDone?.(await googleAuth(credential, password));
	});
	return (
		<form {...form} className="space-y-5">
			<p className="text-[15px] text-text-2">
				<span className="font-semibold wrap-anywhere text-white">{email}</span> already has a FormulaHub password. Write it
				once, and from then on Google opens the same account.
			</p>
			<input type="email" name="email" autoComplete="username" defaultValue={email} readOnly hidden />
			<PasswordField error={errors.password} />
			<FormError>{errors.form}</FormError>
			<Button type="submit" look="red" busy={busy} className="w-full">
				Connect Google
			</Button>
		</form>
	);
}

function Google({ onDone }) {
	const { googleAuth } = useAuth();
	const { scriptLoadedSuccessfully: ready } = useGoogleOAuth();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [connect, setConnect] = useState(null);

	const open = useGoogleLogin({
		onSuccess: async ({ access_token: credential }) => {
			setBusy(true);
			const refused = await googleAuth(credential).then((user) => void onDone?.(user), (reason) => reason);
			setBusy(false);
			if (!refused) return;
			if (refusalCode(refused) === 'CONNECT_GOOGLE') setConnect({ credential, email: refused.response.data.detail.email });
			else setError(refused.message);
		},
		onError: () => setError('Google didn’t confirm it was you. Try again.'),
		onNonOAuthError: ({ type }) =>
			type !== 'popup_closed' && setError('The Google window couldn’t open. Allow pop-ups for this site and try again.'),
	});

	return (
		<>
			<div className="flex items-center gap-4 text-[13px] text-text-2">
				<span aria-hidden className="h-px flex-1 bg-white/15" /> or <span aria-hidden className="h-px flex-1 bg-white/15" />
			</div>
			<Button
				busy={busy}
				className="w-full"
				onClick={() => {
					setError(ready ? '' : 'Google’s sign-in hasn’t loaded. A blocker may be stopping it. You can use your email instead.');
					if (ready) open();
				}}
			>
				<FcGoogle aria-hidden className="text-xl" /> Continue with Google
			</Button>
			<FormError>{error}</FormError>
			<Dialog open={Boolean(connect)} onClose={() => setConnect(null)} title="Connect Google to your account">
				{connect && <Connect {...connect} onDone={onDone} />}
			</Dialog>
		</>
	);
}

/** Only there when the site has a Google client id. */
export default function GoogleButton(props) {
	if (!CLIENT_ID) return null;
	return (
		<GoogleOAuthProvider clientId={CLIENT_ID}>
			<Google {...props} />
		</GoogleOAuthProvider>
	);
}
