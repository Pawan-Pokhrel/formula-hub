import { notFound } from 'next/navigation';
import Kit from './Kit';

export const metadata = { title: 'Kit', robots: { index: false } };

/** Every shared part in every state, for checking by eye, keyboard and axe. Not on the real site. */
export default function KitPage() {
	if (process.env.NODE_ENV === 'production') notFound();
	return <Kit />;
}
