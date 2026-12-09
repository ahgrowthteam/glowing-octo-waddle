import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthShell from '@/components/auth/AuthShell';
import ConnectExtension from '@/components/auth/ConnectExtension';
import { authHref } from '@/lib/auth-next';
import { isAllowedExtensionRedirect, isCodeChallenge } from '@/lib/extension-auth';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
    title: 'Connect extension',
    robots: { index: false, follow: false },
};

type Params = { redirect_uri?: string | string[]; state?: string | string[]; code_challenge?: string | string[] };

export default async function ConnectExtensionPage({ searchParams }: { searchParams: Promise<Params> }) {
    const { redirect_uri: redirectUri, state, code_challenge: codeChallenge } = await searchParams;
    const session = await getSession();

    const valid =
        typeof redirectUri === 'string' &&
        typeof state === 'string' &&
        isCodeChallenge(codeChallenge) &&
        isAllowedExtensionRedirect(redirectUri);

    if (!valid) {
        return (
            <AuthShell>
                <div className="space-y-3 text-center">
                    <h1 className="font-display text-2xl font-bold">This link doesn’t work</h1>
                    <p className="text-sm text-ink-muted">
                        Open the ExamGhost extension and choose “Continue with Google” again. If you still see this,
                        update the extension.
                    </p>
                </div>
            </AuthShell>
        );
    }

    if (!session) {
        const query = new URLSearchParams({ redirect_uri: redirectUri, state, code_challenge: codeChallenge });
        redirect(authHref('/sign-in', `/extension/connect?${query}`));
    }

    return (
        <AuthShell>
            <ConnectExtension email={session.user.email} request={{ redirectUri, state, codeChallenge }} />
        </AuthShell>
    );
}
