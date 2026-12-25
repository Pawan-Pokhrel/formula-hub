import { SiteCard } from '@/components/share/Cards';
import { getCircuitOutline } from '@/lib/circuits';
import { circuitLine, shareImage, SIZE } from '@/lib/share/picture';

export const alt = 'FormulaHub: replay a race and see where it was decided';
export const size = SIZE;
export const contentType = 'image/jpeg';

export default async function Image() {
	return shareImage(<SiteCard line={await circuitLine(getCircuitOutline('suzuka'))} />);
}
