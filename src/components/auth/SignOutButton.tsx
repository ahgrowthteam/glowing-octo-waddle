'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

export default function SignOutButton() {
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function handleSignOut() {
        setBusy(true);
        setFailed(false);
        const result = await authClient.signOut().catch(() => null);
        if (!result || result.error) {
            setBusy(false);
            setFailed(true);
            return;
        }
        window.location.assign('/');
    }

    return (
        <div>
            <Button variant="outline" onClick={handleSignOut} disabled={busy}>
                <LogOut className="w-4 h-4" aria-hidden="true" />
                {busy ? 'Signing out…' : 'Sign out'}
            </Button>
            {failed && (
                <p role="alert" className="mt-2 text-sm text-red-800">
                    Could not sign out. Please try again.
                </p>
            )}
        </div>
    );
}
