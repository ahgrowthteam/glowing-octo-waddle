import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import AuthShell from '@/components/auth/AuthShell';
import { safeNextPath } from '@/lib/auth-next';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
    title: 'Sign in',
    alternates: { canonical: '/sign-in' },
    robots: { index: false, follow: false },
};

// Google sign-in failures come back here as ?error=...
function oauthErrorMessage(code: string | string[] | undefined) {
    if (!code) return undefined;
    if (code === 'account_not_linked') {
        return 'This email has an account that was never verified. Create the account again with the form to get a new code. After that, Google sign-in will work too.';
    }
    return 'Google sign-in did not finish. Please try again.';
}

export default async function SignInPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string | string[]; next?: string | string[] }>;
}) {
    const session = await getSession();
    const params = await searchParams;
    const next = safeNextPath(params.next);
    if (session) redirect(next ?? '/dashboard');

    return (
        <AuthShell>
            <AuthForm mode="sign-in" next={next} initialError={oauthErrorMessage(params.error)} />
        </AuthShell>
    );
}
