import { WALL_IDS } from '@/lib/race/yourCalls';
import { redirect } from 'next/navigation';

export default function Page() {
	redirect(`/your-call/${WALL_IDS[0]}`);
}
