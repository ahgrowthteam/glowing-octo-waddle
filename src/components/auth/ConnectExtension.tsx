'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

interface ConnectRequest {
    redirectUri: string;
    state: string;
    codeChallenge: string;
}

export default function ConnectExtension({ email, request }: { email: string; request: ConnectRequest }) {
    const [busy, setBusy] = useState<'connect' | 'switch' | null>(null);
    const [error, setError] = useState('');

    async function connect() {
        setBusy('connect');
        setError('');
        try {
            const res = await fetch('/api/extension/auth/authorize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request),
            });
            const data = (await res.json()) as { ok?: boolean; redirectTo?: string; error?: string };
            if (!res.ok || !data.redirectTo) {
                setError(data.error || 'Could not connect the extension.');
                setBusy(null);
                return;
            }
            // Chrome catches this address, closes the window and hands it to the extension.
            window.location.assign(data.redirectTo);
        } catch {
            setError('Could not reach the server. Check your connection and try again.');
            setBusy(null);
        }
    }

    async function switchAccount() {
        setBusy('switch');
        await authClient.signOut().catch(() => {});
        // The page sends a signed-out visitor to sign in, then brings them back here.
        window.location.reload();
    }

    return (
        <div className="space-y-5 text-center">
            <h1 className="font-display text-2xl font-bold">Connect the ExamGhost extension</h1>
            <p className="text-sm text-ink-muted break-words">
                The extension will be signed in as <strong className="text-ink">{email}</strong>. Any other extension
                using this account will be signed out.
            </p>
            {error && (
                <p role="alert" className="rounded-lg border border-red-600/20 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                    {error}
                </p>
            )}
            <Button size="lg" className="w-full" onClick={connect} disabled={busy !== null}>
                {busy === 'connect' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                Connect
            </Button>
            <button
                type="button"
                onClick={switchAccount}
                disabled={busy !== null}
                className="text-sm font-semibold text-cobalt hover:underline disabled:opacity-60"
            >
                Use a different account
            </button>
            <p className="text-xs text-ink-muted">
                Only press Connect if you just chose to sign in from the extension. Otherwise, close this window.
            </p>
        </div>
    );
}
