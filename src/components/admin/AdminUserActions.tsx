'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import type { AdminUserRow } from '@/components/admin/AdminDashboardClient';

const ACTIONS = [
    { value: 'grant:monthly', label: 'Grant Monthly (30 days)' },
    { value: 'grant:yearly', label: 'Grant Academic Year (365 days)' },
    { value: 'grant:lifetime', label: 'Grant Lifetime' },
    { value: 'revoke', label: 'Revoke plan', paidOnly: true },
    { value: 'rotate-key', label: 'Regenerate license key', paidOnly: true },
    { value: 'reset-usage', label: 'Reset today’s usage' },
];

export default function AdminUserActions({
    user,
    onResult,
}: {
    user: AdminUserRow;
    onResult: (result: { ok: boolean; text: string }) => void;
}) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    const run = async (value: string) => {
        const option = ACTIONS.find((a) => a.value === value);
        if (!option || !window.confirm(`${option.label} for ${user.email}?`)) return;
        const [action, plan] = value.split(':');
        setBusy(true);
        try {
            const res = await fetch('/api/admin/users/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, plan, userId: user.id }),
            });
            const data = (await res.json()) as { ok?: boolean; error?: string };
            if (!res.ok || !data.ok) {
                onResult({ ok: false, text: data.error || 'Action failed.' });
            } else {
                onResult({ ok: true, text: `Done: ${option.label} for ${user.email}.` });
            }
            // Refreshes on 401 too, which brings back the login form if the admin session expired.
            router.refresh();
        } catch {
            onResult({ ok: false, text: 'Network error. Nothing was confirmed; check the table before retrying.' });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex items-center gap-2">
            <select
                value=""
                disabled={busy}
                onChange={(e) => run(e.target.value)}
                aria-label={`Actions for ${user.email}`}
                className="rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
                <option value="">Actions…</option>
                {ACTIONS.filter((a) => !a.paidOnly || user.plan !== 'free').map((a) => (
                    <option key={a.value} value={a.value}>
                        {a.label}
                    </option>
                ))}
            </select>
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        </div>
    );
}
