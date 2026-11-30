'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock } from 'lucide-react';

export default function AdminLoginForm({ isConfigured }: { isConfigured: boolean }) {
    const router = useRouter();
    const [secret, setSecret] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ secret }),
            });
            const data = (await res.json()) as { ok?: boolean; error?: string };
            if (!res.ok || !data.ok) {
                setError(data.error || 'Invalid secret.');
                return;
            }
            router.refresh();
        } catch {
            setError('Network error signing in.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-ink/10 bg-white p-7 sm:p-8 shadow-card">
            <div className="w-11 h-11 rounded-2xl bg-cobalt/10 text-cobalt flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">Admin Access</h1>
            <p className="text-xs text-ink-muted mt-1 mb-6">
                Enter your developer admin secret to view users, Stripe plans, and extension usage.
            </p>

            {!isConfigured && (
                <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <code>ADMIN_SECRET</code> is not set yet. Add it to <code>.dev.vars</code> locally or run{' '}
                    <code>npx wrangler secret put ADMIN_SECRET</code> in production.
                </div>
            )}

            {error && (
                <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="admin-secret" className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                        Admin Login Secret
                    </label>
                    <input
                        id="admin-secret"
                        type="password"
                        value={secret}
                        onChange={(e) => setSecret(e.target.value)}
                        placeholder="Enter ADMIN_SECRET"
                        required
                        className="w-full rounded-xl border border-ink/15 bg-cream/40 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt"
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading || !isConfigured}
                    className="w-full rounded-xl bg-ink py-2.5 px-4 text-sm font-bold text-white hover:bg-black disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Unlock Admin Panel</span>
                </button>
            </form>
        </div>
    );
}
