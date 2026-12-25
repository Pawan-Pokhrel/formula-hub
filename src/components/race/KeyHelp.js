import Dialog from '@/components/ui/Dialog';
import { PLAYER_KEYS } from './useRaceKeys';

export default function KeyHelp({ open, onClose, more = [] }) {
	return (
		<Dialog open={open} onClose={onClose} title="Keyboard shortcuts">
			<dl className="divide-y divide-white/10">
				{[...PLAYER_KEYS, ...more, ['?', 'This list']].map(([keys, what]) => (
					<div key={keys} className="flex items-center justify-between gap-6 py-2.5 text-[15px]">
						<dt className="font-semibold whitespace-nowrap">{keys}</dt>
						<dd className="text-right text-text-2">{what}</dd>
					</div>
				))}
			</dl>
			<p className="mt-4 text-[13px] text-text-2">Shortcuts rest while you type in a field or use a list.</p>
		</Dialog>
	);
}
