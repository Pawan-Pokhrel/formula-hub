import Image from 'next/image';

/** A small flag. The country's name is always written beside it, or given as `title`. */
export default function Flag({ code, title, className = '' }) {
	if (!code) return null;
	return (
		<Image
			src={`/images/flags/${code}.svg`}
			alt={title ?? ''}
			width={30}
			height={20}
			unoptimized
			className={`h-5 w-[30px] shrink-0 rounded-[3px] border border-white/70 object-cover ${className}`}
		/>
	);
}
