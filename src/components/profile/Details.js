'use client';

import FormError from '@/components/auth/FormError';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import authApi from '@/lib/api/authApi';
import { rules } from '@/lib/auth/rules';
import { useForm } from '@/lib/auth/useForm';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import { useState } from 'react';
import LeaveWarning from './LeaveWarning';
import PhotoEditor from './PhotoEditor';
import { useAsk } from './SessionGuard';

const CHECKS = { fullName: rules.name, username: rules.username };
const tidy = (text) => text.trim().replace(/\s+/g, ' ');

/** What was typed that differs from what is saved. */
function changesIn(values, user) {
	const changes = {};
	if (tidy(values.fullName) !== user.fullName) changes.fullName = tidy(values.fullName);
	if (tidy(values.username) !== (user.username ?? '')) changes.username = tidy(values.username) || null;
	return changes;
}

function Phone({ number }) {
	const ask = useAsk();
	const { setUser } = useAuth();
	const [busy, setBusy] = useState(false);
	const remove = async () => {
		setBusy(true);
		await ask(() => authApi.updateProfile({ phoneNumber: null })).then(
			({ data }) => {
				setUser(data);
				toast.success('Your phone number is removed.');
			},
			(error) => toast.error(`Your phone number is still there. ${error.message}`)
		);
		setBusy(false);
	};
	return (
		<div className="panel-inset mt-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
			<p className="text-[15px]">
				Phone number: {number} <span className="block text-[13px] text-text-2">We no longer use phone numbers. You can remove yours.</span>
			</p>
			<Button size="sm" busy={busy} onClick={remove}>
				Remove
			</Button>
		</div>
	);
}

export default function Details({ user }) {
	const ask = useAsk();
	const { setUser } = useAuth();
	const [unsaved, setUnsaved] = useState(false);
	const { form, errors, busy } = useForm(CHECKS, async (values) => {
		const changes = changesIn(values, user);
		if (Object.keys(changes).length) {
			const { data } = await ask(() => authApi.updateProfile(changes));
			setUser(data);
			toast.success('Your details are saved.');
		}
		setUnsaved(false);
	});
	const look = (node) => setUnsaved(Object.keys(changesIn(Object.fromEntries(new FormData(node)), user)).length > 0);

	return (
		<div className="panel p-5 sm:p-7">
			<PhotoEditor user={user} />
			<form
				{...form}
				className="mt-7"
				onInput={(event) => {
					form.onInput(event);
					look(event.currentTarget);
				}}
				onReset={() => setUnsaved(false)}
			>
				<div className="grid gap-5 md:grid-cols-2">
					<Field label="Name" name="fullName" autoComplete="name" maxLength={100} defaultValue={user.fullName} error={errors.fullName} />
					<Field
						label="Username (optional)"
						name="username"
						autoComplete="nickname"
						maxLength={50}
						defaultValue={user.username ?? ''}
						error={errors.username}
					/>
				</div>
				<div className="mt-5 empty:hidden">
					<FormError>{errors.form}</FormError>
				</div>
				{unsaved && (
					<div className="mt-5 flex flex-wrap items-center gap-3">
						<Button type="submit" look="red" busy={busy}>
							Save changes
						</Button>
						<Button type="reset" look="quiet">
							Undo
						</Button>
						<p role="status" className="text-sm text-gold">
							Not saved yet
						</p>
					</div>
				)}
			</form>
			{user.phoneNumber && <Phone number={user.phoneNumber} />}
			<LeaveWarning unsaved={unsaved} />
		</div>
	);
}
