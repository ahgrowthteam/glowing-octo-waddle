import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import AuthShell from '@/components/auth/AuthShell';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
    title: 'Create account',
    alternates: { canonical: '/sign-up' },
    robots: { index: false, follow: false },
};

export default async function SignUpPage() {
    if (await getSession()) redirect('/dashboard');

    return (
        <AuthShell>
            <AuthForm mode="sign-up" />
        </AuthShell>
    );
}
