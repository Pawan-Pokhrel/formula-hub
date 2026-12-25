import Link from '@/components/common/IntentLink';

function PulseCard({ className = '' }) {
	return (
		<div
			className={`rounded-2xl border border-white/12 bg-white/6 animate-pulse ${className}`}
		/>
	);
}

export default function TeamDetailLoading() {
	return (
		<div className="min-h-screen bg-black text-white pt-24 px-6 md:px-12 lg:px-20 bg-[url('/images/FormulaHub-BG.avif')] bg-cover bg-fixed bg-center">
			<div className="fixed inset-0 bg-black/90 z-0" />
			<div className="relative z-10 max-w-[1400px] mx-auto pb-12">
				<Link
					href="/teams"
					className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors mb-5"
				>
					Back to Teams
				</Link>

				<div className="mb-4 rounded-2xl border border-white/12 bg-white/6 px-4 py-3">
					<div className="h-[54px] rounded-xl bg-white/8 animate-pulse" />
				</div>

				<PulseCard className="h-[360px] rounded-3xl" />
				<PulseCard className="mt-4 h-[220px] rounded-3xl" />
				<div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
					<PulseCard className="h-[200px]" />
					<PulseCard className="h-[200px]" />
				</div>
			</div>
		</div>
	);
}
