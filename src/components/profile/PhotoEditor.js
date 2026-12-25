'use client';

import FormError from '@/components/auth/FormError';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import authApi from '@/lib/api/authApi';
import { cropPhoto, openPhoto } from '@/lib/cropPhoto';
import toast from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import dynamic from 'next/dynamic';
import { useId, useRef, useState } from 'react';
import Avatar from './Avatar';
import { useAsk } from './SessionGuard';

const MAX_ZOOM = 3;
const Cropper = dynamic(() => import('react-easy-crop'), { ssr: false });

function Crop({ photo, onDone, onCancel }) {
	const ask = useAsk();
	const { setUser } = useAuth();
	const [at, setAt] = useState({ x: 0, y: 0 });
	const [zoom, setZoom] = useState(1);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const square = useRef(null);
	const id = useId();

	const save = async () => {
		if (!square.current) return;
		setBusy(true);
		setError('');
		const refused = await cropPhoto(photo.image, square.current)
			.then((blob) => ask(() => authApi.uploadAvatar(blob)))
			.then(({ data }) => void setUser(data), (reason) => reason);
		setBusy(false);
		if (refused) setError(refused.message);
		else {
			toast.success('Your photo is saved.');
			onDone();
		}
	};

	return (
		<div className="space-y-4">
			<div className="relative h-72 overflow-hidden rounded-2xl bg-black sm:h-80">
				<Cropper
					image={photo.url}
					crop={at}
					zoom={zoom}
					maxZoom={MAX_ZOOM}
					aspect={1}
					cropShape="round"
					showGrid={false}
					onCropChange={setAt}
					onZoomChange={setZoom}
					onCropComplete={(_, pixels) => {
						square.current = pixels;
					}}
					cropperProps={{ 'aria-label': 'Position of the photo. Move it with the arrow keys.', role: 'group' }}
				/>
			</div>
			<div>
				<label htmlFor={id} className="text-sm font-medium text-white/85">
					Zoom
				</label>
				<input
					id={id}
					type="range"
					min={1}
					max={MAX_ZOOM}
					step={0.05}
					value={zoom}
					onChange={(event) => setZoom(Number(event.target.value))}
					className="range"
					style={{ '--p': `${((zoom - 1) / (MAX_ZOOM - 1)) * 100}%` }}
				/>
				<p className="text-[13px] text-text-2">Drag the photo, or use the arrow keys, until your face is in the circle.</p>
			</div>
			<FormError>{error}</FormError>
			<div className="flex flex-wrap gap-3">
				<Button look="red" busy={busy} onClick={save}>
					Save photo
				</Button>
				<Button onClick={onCancel}>Cancel</Button>
			</div>
		</div>
	);
}

export default function PhotoEditor({ user }) {
	const ask = useAsk();
	const { setUser } = useAuth();
	const file = useRef(null);
	const [photo, setPhoto] = useState(null);
	const [error, setError] = useState('');
	const [removing, setRemoving] = useState(false);

	const close = () => {
		if (photo) URL.revokeObjectURL(photo.url);
		setPhoto(null);
	};
	const choose = async ({ target }) => {
		const [chosen] = target.files;
		target.value = ''; // the same file can be chosen again
		if (!chosen) return;
		setError('');
		await openPhoto(chosen).then(setPhoto, (reason) => setError(reason.message));
	};
	const remove = async () => {
		setRemoving(true);
		setError('');
		await ask(() => authApi.updateProfile({ avatarUrl: null })).then(
			({ data }) => {
				setUser(data);
				toast.success('Your photo is removed.');
			},
			(reason) => setError(reason.message)
		);
		setRemoving(false);
	};

	return (
		<div>
			<div className="flex flex-wrap items-center gap-5">
				<Avatar user={user} className="h-24 w-24 text-3xl" />
				<div className="flex flex-wrap gap-3">
					<input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={choose} hidden />
					<Button onClick={() => file.current.click()}>{user.avatarUrl ? 'Change photo' : 'Add a photo'}</Button>
					{user.avatarUrl && (
						<Button look="quiet" busy={removing} onClick={remove}>
							Remove
						</Button>
					)}
				</div>
			</div>
			{error && (
				<div className="mt-4">
					<FormError>{error}</FormError>
				</div>
			)}
			<Dialog open={Boolean(photo)} onClose={close} title="Place your photo">
				{photo && <Crop photo={photo} onDone={close} onCancel={close} />}
			</Dialog>
		</div>
	);
}
