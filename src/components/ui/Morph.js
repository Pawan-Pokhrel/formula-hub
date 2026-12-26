import { ViewTransition } from 'react';

/**
 * Keeps one thing on screen while the page changes (signature 3): the same `name` on a card and
 * on the page it opens. `part` is "plate", "photo" or "name". Only links do this, not Back.
 */
export default function Morph({ name, part, children }) {
	return (
		<ViewTransition name={`${name}-${part}`} share={`morph morph-${part}`} default="none">
			{children}
		</ViewTransition>
	);
}
