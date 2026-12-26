import AvatarImage from '@/components/common/CachedAvatarImage';

/** The person's photo, or their initials. */
export default function Avatar({ user, className = '' }) {
	const initials = user.fullName
		.split(' ')
		.filter(Boolean)
		.map((word) => [...word][0])
		.filter((_, at, all) => at === 0 || at === all.length - 1)
		.join('');
	return (
		<span
			aria-hidden
			className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white/80 bg-black/45 font-hero font-black uppercase shadow-[0_16px_40px_-12px_#000] ${className}`}
		>
			<AvatarImage src={user.avatarUrl} sizes="160px" className="object-cover" fallback={initials} />
		</span>
	);
}
