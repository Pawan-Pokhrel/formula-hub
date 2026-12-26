/** A problem that belongs to no single field. */
export default function FormError({ children }) {
	if (!children) return null;
	return (
		<p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/12 px-4 py-3 text-sm font-medium text-red-200">
			{children}
		</p>
	);
}
