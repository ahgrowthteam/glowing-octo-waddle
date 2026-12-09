'use client';

import { useMemo, useState } from 'react';
import type { AiUsageReport, AiUsageTotals } from '@/lib/ai-usage';
import { formatTokens, formatUsd } from '@/lib/format-usage';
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
    solvesToday: number;
    totalSolves: number;
    lastUsedAt: string | null;
}

export interface AdminSubscriptionRow {
    id: string;
    email: string;
    plan: string;
    status: string;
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
    aiUsage,
}: {
    users: AdminUserRow[];
    subscriptions: AdminSubscriptionRow[];
    usageRows: AdminUsageRow[];
    aiUsage: AiUsageReport | null;
}) {
    const router = useRouter();
    const [tab, setTab] = useState<'users' | 'paid' | 'usage' | 'ai'>('users');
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
                    u.name.toLowerCase().includes(q)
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

    const filteredAiUsers = useMemo(
        () =>
            (aiUsage?.byUser ?? []).filter(
                (r) => !q || (r.email ?? '').toLowerCase().includes(q) || (r.userId ?? '').toLowerCase().includes(q)
            ),
        [aiUsage, q]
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
                        { id: 'ai', label: 'AI Usage & Cost' },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id as 'users' | 'paid' | 'usage' | 'ai')}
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
                        placeholder="Search email, name, or IP..."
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
                                    <th className="py-3 px-4">Solves (Today / Total)</th>
                                    <th className="py-3 px-4">Joined</th>
                                    <th className="py-3 px-4">Manage</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {filteredUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-ink-muted">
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
                                    <th className="py-3 px-4">Stripe Customer</th>
                                    <th className="py-3 px-4">Period End</th>
                                    <th className="py-3 px-4">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {filteredSubs.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-ink-muted">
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

                    {tab === 'ai' && <AiUsageTab report={aiUsage} users={filteredAiUsers} />}
                </div>
            </div>
        </div>
    );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
    return (
        <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">{label}</div>
            <div className="font-display text-xl font-black mt-1">{value}</div>
            {sub && <div className="text-[11px] text-ink-muted mt-0.5">{sub}</div>}
        </div>
    );
}

function UsageCells({ r }: { r: AiUsageTotals }) {
    return (
        <>
            <td className="py-3 px-4">{r.calls}</td>
            <td className="py-3 px-4">{formatTokens(r.promptTokens)}</td>
            <td className="py-3 px-4">{formatTokens(r.outputTokens)}</td>
            <td className="py-3 px-4">{formatTokens(r.totalTokens)}</td>
            <td className="py-3 px-4 font-semibold">{formatUsd(r.costMicros)}</td>
        </>
    );
}

const USAGE_HEADS = ['AI calls', 'Input tokens', 'Output tokens', 'Total tokens', 'Cost (est.)'];

function UsageTable({
    title,
    firstHead,
    rows,
    empty,
}: {
    title: string;
    firstHead: string;
    rows: Array<{ key: string; label: string; totals: AiUsageTotals; extra?: string }>;
    empty: string;
}) {
    return (
        <div>
            <h3 className="px-4 pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">{title}</h3>
            <table className="w-full text-left text-xs">
                <thead className="bg-cream/80 border-y border-ink/10 text-ink-muted uppercase text-[10px] tracking-wider">
                    <tr>
                        <th className="py-3 px-4">{firstHead}</th>
                        {USAGE_HEADS.map((h) => (
                            <th key={h} className="py-3 px-4">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.06]">
                    {rows.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="py-6 text-center text-ink-muted">
                                {empty}
                            </td>
                        </tr>
                    ) : (
                        rows.map((r) => (
                            <tr key={r.key} className="hover:bg-cream/40">
                                <td className="py-3 px-4 font-semibold">
                                    {r.label}
                                    {r.extra && <span className="ml-2 font-normal text-ink-muted">{r.extra}</span>}
                                </td>
                                <UsageCells r={r.totals} />
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

function AiUsageTab({ report, users }: { report: AiUsageReport | null; users: AiUsageReport['byUser'] }) {
    if (!report) {
        return (
            <p className="py-8 px-4 text-center text-xs text-ink-muted">
                AI usage is not available yet. Run the latest D1 migration (<code>0005_ai_usage_log.sql</code>).
            </p>
        );
    }
    const perCall = report.total.calls ? report.total.costMicros / report.total.calls : 0;
    const line = (t: AiUsageTotals) => `${t.calls} calls · ${formatTokens(t.totalTokens)} tokens`;
    return (
        <div className="pb-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4">
                <Stat label="Today" value={formatUsd(report.today.costMicros)} sub={line(report.today)} />
                <Stat label="Last 30 days" value={formatUsd(report.last30Days.costMicros)} sub={line(report.last30Days)} />
                <Stat label="All time" value={formatUsd(report.total.costMicros)} sub={line(report.total)} />
                <Stat
                    label="Average per answer"
                    value={formatUsd(perCall)}
                    sub={`${formatTokens(report.total.promptTokens)} in · ${formatTokens(report.total.outputTokens)} out`}
                />
            </div>
            <p className="px-4 pb-2 text-[11px] text-ink-muted">
                Cost is an estimate: tokens reported by Gemini × the prices in <code>src/lib/ai-usage.ts</code>. Only
                answers that were returned are counted, so a slower model that was cancelled is not included. Output
                tokens include thinking. Counting started when this feature was deployed.
            </p>
            <UsageTable
                title="By user (highest cost first)"
                firstHead="User"
                empty="No AI usage recorded yet."
                rows={users.map((u) => ({
                    key: u.userId ?? u.email ?? 'unknown',
                    label: u.email ?? u.userId ?? 'Unknown',
                    totals: u,
                    extra: `last ${formatDate(u.lastAt)}`,
                }))}
            />
            <UsageTable
                title="By model"
                firstHead="Model"
                empty="No AI usage recorded yet."
                rows={report.byModel.map((m) => ({ key: m.model, label: m.model, totals: m }))}
            />
            <UsageTable
                title="By day (last 30 days, UTC)"
                firstHead="Day"
                empty="No AI usage recorded yet."
                rows={report.byDay.map((d) => ({ key: d.day, label: d.day, totals: d }))}
            />
        </div>
    );
}
