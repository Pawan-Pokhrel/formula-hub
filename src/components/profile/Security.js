'use client';

import CodeInput from '@/components/auth/CodeInput';
import FormError from '@/components/auth/FormError';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import authApi from '@/lib/api/authApi';
import { onlyDigits, PASSWORD_RULE, rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import { useState } from 'react';
import { useAsk } from './SessionGuard';

function AskEmail({ onSent }) {
	const ask = useAsk();
	const { form, errors, busy } = useForm({ newEmail: rules.email, password: rules.password }, async (values) => {
		const newEmail = values.newEmail.trim();
		await ask(() => authApi.requestEmailChange({ newEmail, password: values.password }));
		onSent(newEmail);
	});
	return (
		<form {...form} className="space-y-5">
			<p className="text-[15px] text-text-2">We send a code to your old and your new address. Both are needed, so nobody else can move your account.</p>
			<Field label="New email" name="newEmail" type="email" autoComplete="email" autoCapitalize="none" error={errors.newEmail} />
			<PasswordField label="Your password" error={errors.password} />
			<FormError>{errors.form}</FormError>
			<Button type="submit" look="red" busy={busy} className="w-full">
				Send the codes
			</Button>
		</form>
	);
}

function Confirmed({ email }) {
	return (
		<p className="panel-inset px-4 py-3 text-[15px]">
			<span className="font-semibold text-personal">Confirmed</span> <span className="wrap-anywhere">{email}</span>
		</p>
	);
}

function ConfirmEmail({ user, newEmail, onDone, onAgain }) {
	const ask = useAsk();
	const { setUser } = useAuth();
	const [oldDone, setOldDone] = useState(false);
	const [newDone, setNewDone] = useState(false);
	const checks = { ...(!oldDone && { old: rules.code }), ...(!newDone && { new: rules.code }) };
	const { form, errors, busy } = useForm(checks, async (codes) => {
		// One at a time: a wrong second code must not spoil a right first one.
		for (const channel of Object.keys(checks)) {
			const answer = await ask(() => authApi.verifyEmailChange({ newEmail, code: onlyDigits(codes[channel]), channel }));
			setOldDone(answer.oldEmailVerified);
			setNewDone(answer.newEmailVerified);
			if (!answer.completed) continue;
			setUser(answer.data);
			toast.success('Your email is changed. Other devices are signed out.');
			onDone();
		}
	});
	return (
		<form {...form} className="space-y-6">
			{oldDone ? <Confirmed email={user.email} /> : <CodeInput label={`Code sent to ${user.email}`} name="old" error={errors.old} />}
			{newDone ? <Confirmed email={newEmail} /> : <CodeInput label={`Code sent to ${newEmail}`} name="new" error={errors.new} />}
			<FormError>{errors.form}</FormError>
			<div className="flex flex-wrap gap-3">
				<Button type="submit" look="red" busy={busy}>
					Change my email
				</Button>
				<Button look="quiet" onClick={onAgain}>
					Start again
				</Button>
			</div>
		</form>
	);
}

function ChangeEmail({ user, onDone }) {
	const [newEmail, setNewEmail] = useState(null);
	return newEmail ?
			<ConfirmEmail user={user} newEmail={newEmail} onDone={onDone} onAgain={() => setNewEmail(null)} />
		:	<AskEmail onSent={setNewEmail} />;
}

function ChangePassword({ user, onDone }) {
	const ask = useAsk();
	const { form, errors, busy } = useForm(
		{ currentPassword: rules.password, newPassword: rules.newPassword },
		async ({ currentPassword, newPassword }) => {
			const { message } = await ask(() => authApi.changePassword({ currentPassword, newPassword }));
			toast.success(message);
			onDone();
		}
	);
	return (
		<form {...form} className="space-y-5">
			<input type="email" name="email" autoComplete="username" defaultValue={user.email} readOnly hidden />
			<PasswordField label="Current password" name="currentPassword" error={errors.currentPassword} />
			<PasswordField
				label="New password"
				name="newPassword"
				autoComplete="new-password"
				hint={errors.newPassword === PASSWORD_RULE ? undefined : PASSWORD_RULE}
				error={errors.newPassword}
			/>
			<FormError>{errors.form}</FormError>
			<Button type="submit" look="red" busy={busy} className="w-full">
				Save new password
			</Button>
			<p className="text-[13px] text-text-2">You stay signed in here. Every other device is signed out.</p>
		</form>
	);
}

function Row({ title, children, action }) {
	return (
		<li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 first:pt-0 last:pb-0">
			<div className="min-w-0 flex-1 basis-56">
				<h3 className="text-[15px] font-semibold">{title}</h3>
				<p className="mt-0.5 text-[15px] break-words text-text-2">{children}</p>
			</div>
			{action}
		</li>
	);
}

export default function Security({ user }) {
	const ask = useAsk();
	const { logout } = useAuth();
	const [open, setOpen] = useState(null);
	const [busy, setBusy] = useState(null);
	const hasPassword = !user.isGoogleAuth;
	const close = () => setOpen(null);

	const run = async (name, request) => {
		setBusy(name);
		await request().then(
			(answer) => answer && toast.success(answer.message),
			(error) => toast.error(error.message)
		);
		setBusy(null);
	};

	return (
		<div className="panel p-5 sm:p-7">
			<ul className="divide-y divide-white/10">
				<Row title="Email" action={hasPassword && <Button size="sm" onClick={() => setOpen('email')}>Change email</Button>}>
					{user.email}
					{!hasPassword && '. It comes from your Google account.'}
				</Row>
				<Row title="Password" action={hasPassword && <Button size="sm" onClick={() => setOpen('password')}>Change password</Button>}>
					{hasPassword ? 'Stored so that nobody can read it, not even us.' : 'There is none: you sign in with Google.'}
				</Row>
				{hasPassword && (
					<Row title="Google">
						{user.googleConnected ?
							'Connected. Google opens this account too.'
						:	'Not connected. Choose Google the next time you sign in to connect it.'}
					</Row>
				)}
				<Row
					title="Other devices"
					action={
						<Button size="sm" busy={busy === 'others'} onClick={() => run('others', () => ask(authApi.signOutOthers))}>
							Sign out other devices
						</Button>
					}
				>
					Lost a phone, or used a shared computer? End every session except this one.
				</Row>
				<Row
					title="This device"
					action={
						<Button size="sm" busy={busy === 'here'} onClick={() => run('here', logout)}>
							Sign out
						</Button>
					}
				>
					You stay signed in for 30 days.
				</Row>
			</ul>
			<Dialog open={open === 'email'} onClose={close} title="Change your email">
				<ChangeEmail user={user} onDone={close} />
			</Dialog>
			<Dialog open={open === 'password'} onClose={close} title="Change your password">
				<ChangePassword user={user} onDone={close} />
			</Dialog>
		</div>
	);
}
