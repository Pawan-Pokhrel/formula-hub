import RegisterPageClient from '@/components/auth/RegisterPageClient';
import GoogleAuthWrapper from '@/providers/GoogleAuthWrapper';

export const metadata = { title: 'Create your account', robots: { index: false } };

export default function Page() {
	return (
		<GoogleAuthWrapper>
			<RegisterPageClient />
		</GoogleAuthWrapper>
	);
}
