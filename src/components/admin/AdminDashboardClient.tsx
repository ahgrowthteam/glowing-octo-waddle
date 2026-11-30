'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Search } from 'lucide-react';
import AdminUserActions from '@/components/admin/AdminUserActions';

export interface AdminUserRow {
    id: string;
    name: string;
    email: string;
    emailVerified: number;
    createdAt: string;
    plan: string;
    status: string;
    licenseKey: string | null;
    solvesToday: number;
    totalSolves: number;
    lastUsedAt: string | null;
}

export interface AdminSubscriptionRow {
    id: string;
    email: string;
    plan: string;
    status: string;
    licenseKey: string | null;
    amountPaidCents: number | null;
    currency: string | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: number;
    createdAt: string;
}

export interface AdminUsageRow {
    id: string;
    email: string | null;
    lastIp: string | null;
    plan: string;
    todayDate: string;
    todayCount: number;
    totalCount: number;
    lastModel: string | null;
    lastUsedAt: string;
}

function formatDate(val: string | null | undefined): string {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return val;
    return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'UTC',
    }).format(d);
}

function PlanBadge({ plan }: { plan: string }) {
    const styles: Record<string, string> = {
        lifetime: 'bg-amber-100 text-amber-900 border-amber-300',
        yearly: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        monthly: 'bg-blue-100 text-blue-900 border-blue-300',
        free: 'bg-black/5 text-ink-muted border-black/10',
    };
    return (
        <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                styles[plan] ?? styles.free
            }`}
        >
            {plan}
        </span>
    );
}

export default function AdminDashboardClient({
    users,
    subscriptions,
    usageRows,
}: {
    users: AdminUserRow[];
    subscriptions: AdminSubscriptionRow[];
    usageRows: AdminUsageRow[];
}) {
    const router = useRouter();
    const [tab, setTab] = useState<'users' | 'paid' | 'usage'>('users');
    const [query, setQuery] = useState('');
    const [actionResult, setActionResult] = useState<{ ok: boolean; text: string } | null>(null);
    const [planFilter, setPlanFilter] = useState<'all' | 'free' | 'monthly' | 'yearly' | 'lifetime'>('all');

    const q = query.trim().toLowerCase();

    const filteredUsers = useMemo(
        () =>
            users.filter((u) => {
                if (planFilter !== 'all' && u.plan !== planFilter) return false;
                if (!q) return true;
                return (
                    u.email.toLowerCase().includes(q) ||
                    u.name.toLowerCase().includes(q) ||
                    (u.licenseKey ?? '').toLowerCase().includes(q)
                );
            }),
        [users, planFilter, q]
    );

    const filteredSubs = useMemo(
        () =>
            subscriptions.filter((s) => {
                if (planFilter !== 'all' && s.plan !== planFilter) return false;
                if (!q) return true;
                return (
                    s.email.toLowerCase().includes(q) ||
                    (s.licenseKey ?? '').toLowerCase().includes(q) ||
                    (s.stripeCustomerId ?? '').toLowerCase().includes(q)
                );
            }),
        [subscriptions, planFilter, q]
    );

    const filteredUsage = useMemo(
        () =>
            usageRows.filter((r) => {
                if (planFilter !== 'all' && r.plan !== planFilter) return false;
                if (!q) return true;
                return (
                    (r.email ?? '').toLowerCase().includes(q) ||
                    (r.lastIp ?? '').toLowerCase().includes(q) ||
                    r.id.toLowerCase().includes(q)
                );
            }),
        [usageRows, planFilter, q]
    );

    const handleLogout = async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        router.refresh();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'users', label: `All Users (${users.length})` },
                        { id: 'paid', label: `Plans (${subscriptions.length})` },
                        { id: 'usage', label: `Extension Usage (${usageRows.length})` },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id as 'users' | 'paid' | 'usage')}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                tab === t.id
                                    ? 'bg-ink text-white'
                                    : 'bg-white border border-ink/10 text-ink hover:bg-cream'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-cream cursor-pointer"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Lock Admin</span>
                </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search email, name, IP, or license key..."
                        className="w-full rounded-xl border border-ink/15 bg-white pl-10 pr-4 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-cobalt"
                    />
                </div>
                <select
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value as typeof planFilter)}
                    aria-label="Filter by plan"
                    className="rounded-xl border border-ink/15 bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-cobalt"
                >
                    <option value="all">All plans</option>
                    <option value="free">Free</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Academic Year</option>
                    <option value="lifetime">Lifetime</option>
                </select>
            </div>

            {actionResult && (
                <p
                    role="status"
                    className={`rounded-2xl border px-4 py-3 text-xs ${
                        actionResult.ok
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                >
                    {actionResult.text}
                </p>
            )}

            <div className="rounded-3xl border border-ink/10 bg-white shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                    {tab === 'users' && (
                        <table className="w-full text-left text-xs">
                            <thead className="bg-cream/80 border-b border-ink/10 text-ink-muted uppercase text-[10px] tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Email</th>
                                    <th className="py-3 px-4">Name</th>
                                    <th className="py-3 px-4">Plan</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">License Key</th>
                                    <th className="py-3 px-4">Solves (Today / Total)</th>
                                    <th className="py-3 px-4">Joined</th>
                                    <th className="py-3 px-4">Manage</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {filteredUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-8 text-center text-ink-muted">
                                            No users match your filter.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredUsers.map((u) => (
                                        <tr key={u.id} className="hover:bg-cream/40">
                                            <td className="py-3 px-4 font-semibold">{u.email}</td>
                                            <td className="py-3 px-4">{u.name}</td>
                                            <td className="py-3 px-4">
                                                <PlanBadge plan={u.plan} />
                                            </td>
                                            <td className="py-3 px-4">{u.status}</td>
                                            <td className="py-3 px-4 font-mono">{u.licenseKey ?? '—'}</td>
                                            <td className="py-3 px-4">
                                                {u.solvesToday} / {u.totalSolves}
                                            </td>
                                            <td className="py-3 px-4 text-ink-muted">{formatDate(u.createdAt)}</td>
                                            <td className="py-3 px-4">
                                                <AdminUserActions user={u} onResult={setActionResult} />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'paid' && (
                        <table className="w-full text-left text-xs">
                            <thead className="bg-cream/80 border-b border-ink/10 text-ink-muted uppercase text-[10px] tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Email</th>
                                    <th className="py-3 px-4">Plan</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Amount</th>
                                    <th className="py-3 px-4">License Key</th>
                                    <th className="py-3 px-4">Stripe Customer</th>
                                    <th className="py-3 px-4">Period End</th>
                                    <th className="py-3 px-4">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {filteredSubs.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-8 text-center text-ink-muted">
                                            No paid or granted plans yet.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSubs.map((s) => (
                                        <tr key={s.id} className="hover:bg-cream/40">
                                            <td className="py-3 px-4 font-semibold">{s.email}</td>
                                            <td className="py-3 px-4">
                                                <PlanBadge plan={s.plan} />
                                            </td>
                                            <td className="py-3 px-4">
                                                {s.cancelAtPeriodEnd ? `${s.status} (canceling)` : s.status}
                                            </td>
                                            <td className="py-3 px-4">
                                                {typeof s.amountPaidCents === 'number'
                                                    ? `$${(s.amountPaidCents / 100).toFixed(2)}`
                                                    : '—'}
                                            </td>
                                            <td className="py-3 px-4 font-mono">{s.licenseKey ?? '—'}</td>
                                            <td className="py-3 px-4 font-mono text-[11px]">{s.stripeCustomerId ?? '—'}</td>
                                            <td className="py-3 px-4 text-ink-muted">{formatDate(s.currentPeriodEnd)}</td>
                                            <td className="py-3 px-4 text-ink-muted">{formatDate(s.createdAt)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === 'usage' && (
                        <table className="w-full text-left text-xs">
                            <thead className="bg-cream/80 border-b border-ink/10 text-ink-muted uppercase text-[10px] tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">User / Client</th>
                                    <th className="py-3 px-4">IP Address</th>
                                    <th className="py-3 px-4">Plan</th>
                                    <th className="py-3 px-4">Solves Today</th>
                                    <th className="py-3 px-4">Total Solves</th>
                                    <th className="py-3 px-4">Last Model</th>
                                    <th className="py-3 px-4">Last Active</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {filteredUsage.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-ink-muted">
                                            No extension usage recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredUsage.map((r) => (
                                        <tr key={r.id} className="hover:bg-cream/40">
                                            <td className="py-3 px-4 font-semibold">{r.email ?? r.id}</td>
                                            <td className="py-3 px-4 font-mono">{r.lastIp ?? '—'}</td>
                                            <td className="py-3 px-4">
                                                <PlanBadge plan={r.plan} />
                                            </td>
                                            <td className="py-3 px-4">{r.todayCount}</td>
                                            <td className="py-3 px-4">{r.totalCount}</td>
                                            <td className="py-3 px-4 font-mono text-[11px]">{r.lastModel ?? '—'}</td>
                                            <td className="py-3 px-4 text-ink-muted">{formatDate(r.lastUsedAt)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
