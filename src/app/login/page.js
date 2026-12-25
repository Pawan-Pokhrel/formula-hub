import LoginPageClient from '@/components/auth/LoginPageClient';
import GoogleAuthWrapper from '@/providers/GoogleAuthWrapper';

export const metadata = { title: 'Sign in', robots: { index: false } };

export default function Page() {
	return (
		<GoogleAuthWrapper>
			<LoginPageClient />
		</GoogleAuthWrapper>
	);
}
