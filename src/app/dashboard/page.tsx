import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import SignOutButton from '@/components/auth/SignOutButton';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
    title: 'Dashboard',
    alternates: { canonical: '/dashboard' },
    robots: { index: false, follow: false },
};

export default async function DashboardPage() {
    const session = await getSession();
    if (!session) redirect('/sign-in');

    const { name, email, createdAt } = session.user;
    const details = [
        { label: 'Name', value: name },
        { label: 'Email', value: email },
        {
            label: 'Member since',
            value: new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(createdAt),
        },
    ];

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <Navbar />
            <main id="main-content" className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-cobalt mb-2">Dashboard</p>
                        <h1 className="font-display text-3xl sm:text-4xl font-bold break-words">Hi, {name}</h1>
                    </div>
                    <SignOutButton />
                </div>

                <section aria-labelledby="account-heading" className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-card">
                    <h2 id="account-heading" className="font-display text-lg font-bold mb-4">
                        Your account
                    </h2>
                    <dl className="divide-y divide-ink/[0.08]">
                        {details.map((item) => (
                            <div key={item.label} className="py-3 sm:flex sm:gap-4">
                                <dt className="sm:w-40 shrink-0 text-sm text-ink-muted">{item.label}</dt>
                                <dd className="text-sm font-medium break-all">{item.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </main>
            <Footer />
        </div>
    );
}
