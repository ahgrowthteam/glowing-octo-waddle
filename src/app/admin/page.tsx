import type { Metadata } from 'next';
import AdminDashboardClient, {
    type AdminSubscriptionRow,
    type AdminUsageRow,
    type AdminUserRow,
} from '@/components/admin/AdminDashboardClient';
import AdminLoginForm from '@/components/admin/AdminLoginForm';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { isAdminAuthenticated, isAdminConfigured } from '@/lib/admin-auth';
import { getAiUsageReport, type AiUsageReport } from '@/lib/ai-usage';
import { getEnv } from '@/lib/env';
import { PLANS, type PaidPlanId } from '@/lib/plans';
import { formatUsd } from '@/lib/format-usage';
import { isSubscriptionActive, todayUtcDate, type SubscriptionRecord } from '@/lib/subscriptions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Admin',
    alternates: { canonical: '/admin' },
    robots: { index: false, follow: false },
};

interface RawUser {
    id: string;
    name: string;
    email: string;
    emailVerified: number;
    createdAt: string;
}

function isActive(row: AdminSubscriptionRow): boolean {
    return isSubscriptionActive(row as AdminSubscriptionRow & Pick<SubscriptionRecord, 'plan'>);
}

export default async function AdminPage() {
    const authenticated = await isAdminAuthenticated();

    if (!authenticated) {
        return (
            <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
                <Navbar />
                <main id="main-content" className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-16">
                    <AdminLoginForm isConfigured={isAdminConfigured()} />
                </main>
                <Footer />
            </div>
        );
    }

    const db = getEnv().DB;
    const today = todayUtcDate();
    let migrationWarning = false;

    const usersResult = await db
        .prepare(`SELECT "id", "name", "email", "emailVerified", "createdAt" FROM "user" ORDER BY "createdAt" DESC LIMIT 500`)
        .all<RawUser>();
    const rawUsers = usersResult.results ?? [];

    let subscriptions: AdminSubscriptionRow[] = [];
    try {
        const subResult = await db
            .prepare(`SELECT * FROM "subscription" ORDER BY "updatedAt" DESC LIMIT 500`)
            .all<AdminSubscriptionRow>();
        subscriptions = subResult.results ?? [];
    } catch {
        migrationWarning = true;
    }

    let usageRows: AdminUsageRow[] = [];
    try {
        const usageResult = await db
            .prepare(`SELECT * FROM "extension_usage" ORDER BY "lastUsedAt" DESC LIMIT 500`)
            .all<AdminUsageRow>();
        usageRows = usageResult.results ?? [];
    } catch {
        migrationWarning = true;
    }

    let aiUsage: AiUsageReport | null = null;
    try {
        aiUsage = await getAiUsageReport(db);
    } catch {
        migrationWarning = true;
    }

    const subByEmail = new Map<string, AdminSubscriptionRow>();
    for (const s of subscriptions) {
        const key = s.email.toLowerCase();
        if (!subByEmail.has(key)) subByEmail.set(key, s);
    }

    const usageByEmail = new Map<string, AdminUsageRow>();
    for (const u of usageRows) {
        if (u.email) {
            const key = u.email.toLowerCase();
            if (!usageByEmail.has(key)) usageByEmail.set(key, u);
        }
    }

    const users: AdminUserRow[] = rawUsers.map((u) => {
        const sub = subByEmail.get(u.email.toLowerCase());
        const usage = usageByEmail.get(u.email.toLowerCase());
        const isPaid = sub !== undefined && isActive(sub);
        return {
            id: u.id,
            name: u.name,
            email: u.email,
            emailVerified: u.emailVerified,
            createdAt: u.createdAt,
            plan: isPaid ? sub.plan : 'free',
            status: isPaid ? sub.status : (sub?.status ?? 'free'),
            solvesToday: usage && usage.todayDate === today ? usage.todayCount : 0,
            totalSolves: usage?.totalCount ?? 0,
            lastUsedAt: usage?.lastUsedAt ?? null,
        };
    });

    const activePaid = subscriptions.filter(isActive);
    const planBreakdown = (['monthly', 'yearly', 'lifetime'] as PaidPlanId[]).map((id) => ({
        name: PLANS[id].name,
        count: activePaid.filter((s) => s.plan === id).length,
    }));
    const totalRevenueCents = subscriptions.reduce((sum, s) => sum + (s.amountPaidCents ?? 0), 0);
    const solvesToday = usageRows
        .filter((r) => r.todayDate === today)
        .reduce((sum, r) => sum + r.todayCount, 0);

    const kpis = [
        { label: 'Registered Users', value: String(users.length) },
        { label: 'Active Paid Plans', value: String(activePaid.length) },
        { label: 'Free Users', value: String(users.filter((u) => u.plan === 'free').length) },
        { label: 'Solves Today', value: String(solvesToday) },
        { label: 'AI Cost (30 days, est.)', value: aiUsage ? formatUsd(aiUsage.last30Days.costMicros) : '—' },
        { label: 'Latest Payments', value: `$${(totalRevenueCents / 100).toFixed(2)}` },
    ];

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <Navbar />
            <main id="main-content" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
                <div>
                    <p className="text-sm font-medium text-cobalt mb-1">Developer Admin</p>
                    <h1 className="font-display text-3xl font-bold">Users, Plans &amp; Usage</h1>
                </div>

                {migrationWarning && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                        Run the D1 migrations (<code>npm run db:migrate:local</code> /{' '}
                        <code>npm run db:migrate:remote</code>) to enable the subscription, extension usage and AI usage tables.
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                    {kpis.map((kpi) => (
                        <div key={kpi.label} className="rounded-2xl border border-ink/10 bg-white p-4 shadow-card">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">{kpi.label}</div>
                            <div className="font-display text-2xl font-black mt-1">{kpi.value}</div>
                        </div>
                    ))}
                </div>

                <p className="text-xs text-ink-muted">
                    Active by plan: {planBreakdown.map((p) => `${p.name} ${p.count}`).join(' · ')}. Granted plans are
                    included. “Latest Payments” adds up each customer’s most recent charge; use Stripe for total revenue.
                </p>

                <AdminDashboardClient users={users} subscriptions={subscriptions} usageRows={usageRows} aiUsage={aiUsage} />
            </main>
            <Footer />
        </div>
    );
}
