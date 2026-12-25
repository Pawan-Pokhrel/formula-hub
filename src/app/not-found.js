import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import PageShell from '@/components/ui/PageShell';

export const metadata = { title: 'Off track' };

export default function NotFound() {
	return (
		<PageShell className="grid min-h-[70dvh] items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
			<div>
				<p className="font-hero text-[120px] leading-none font-extrabold tracking-[-0.05em] text-red md:text-[200px]">404</p>
				<h1 className="mt-4 text-3xl font-bold md:text-5xl">Off track</h1>
				<p className="mt-4 max-w-md text-lg text-text-2">This page doesn’t exist. The car is in the gravel, but these still run:</p>
				<div className="mt-8 flex flex-wrap gap-3">
					<Button href="/" look="red">Home</Button>
					<Button href="/standings">Standings</Button>
					<Button href="/drivers">Drivers</Button>
					<Button href="/teams">Teams</Button>
				</div>
			</div>
			<Circuit race="spa" title="The circuit of Spa-Francorchamps" draw weight={1.6} className="hidden w-full text-white lg:block" />
		</PageShell>
	);
}
