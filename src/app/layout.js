import AppFrame from '@/components/shell/AppFrame';
import Footer from '@/components/shell/Footer';
import MotionPrompt from '@/components/shell/MotionPrompt';
import Navbar from '@/components/shell/Navbar';
import Toaster from '@/components/ui/Toaster';
import { MOTION_SCRIPT } from '@/lib/motion/script';
import { absolute } from '@/lib/site';
import { getShellData } from '@/lib/server/season';
import { AuthProvider } from '@/providers/AuthProvider';
import { Geist_Mono, Poppins, Sora, Yellowtail } from 'next/font/google';
import './globals.css';

const poppins = Poppins({ weight: ['400', '500', '600', '700', '800'], subsets: ['latin'], variable: '--font-poppins' });
// Used by a few pages only, so the others don't wait for them.
const sora = Sora({ weight: '800', subsets: ['latin'], variable: '--font-sora', preload: false });
// The closest web font to Brush Script, which only some computers have.
const script = Yellowtail({ weight: '400', subsets: ['latin'], variable: '--font-script-face', preload: false });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', preload: false });

export const metadata = {
	metadataBase: new URL(absolute()),
	// Every page names itself, without what follows the "?". Pages where that matters say so.
	alternates: { canonical: './' },
	applicationName: 'FormulaHub',
	openGraph: { siteName: 'FormulaHub', type: 'website', locale: 'en_GB' },
	twitter: { card: 'summary_large_image' },
	title: { default: 'FormulaHub: replay a race and see where it was decided', template: '%s | FormulaHub' },
	description:
		'Watch full race replays with a timing tower, battles and overtake odds, test pit strategy, and compare drivers and teams since 1950.',
};

export const viewport = { themeColor: '#000000', colorScheme: 'dark' };

export default async function RootLayout({ children }) {
	const { teamOrder, season } = await getShellData();
	return (
		<html lang="en-GB" data-motion="full" suppressHydrationWarning className={`${poppins.variable} ${sora.variable} ${script.variable} ${mono.variable}`}>
			<head>
				<script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
			</head>
			<body className="font-sans antialiased">
				<a href="#content" className="skip-link">
					Skip to content
				</a>
				<div aria-hidden className="stage-car" />
				<AuthProvider>
					<AppFrame nav={<Navbar teamOrder={teamOrder} season={season} />} footer={<Footer />}>
						{children}
					</AppFrame>
					<MotionPrompt />
				</AuthProvider>
				<Toaster />
			</body>
		</html>
	);
}
