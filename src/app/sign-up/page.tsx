import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import AuthShell from '@/components/auth/AuthShell';
import { safeNextPath } from '@/lib/auth-next';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
    title: 'Create account',
    alternates: { canonical: '/sign-up' },
    robots: { index: false, follow: false },
};

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
    const session = await getSession();
    const next = safeNextPath((await searchParams).next);
    if (session) redirect(next ?? '/dashboard');

    return (
        <AuthShell>
            <AuthForm mode="sign-up" next={next} />
        </AuthShell>
    );
}
