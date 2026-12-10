import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Sends after the response is already on its way, so the visitor does not wait for the mail service.
 * It also means the response time no longer shows whether an address has an account.
 * A failure is logged; the form offers "Resend code".
 */
export function sendInBackground(task: Promise<unknown>) {
    const safe = task.catch((error) => console.error('[email] send failed:', error));
    try {
        getCloudflareContext().ctx.waitUntil(safe);
    } catch {
        // No request context (for example a script): the promise still runs.
    }
}

async function sendMail(env: CloudflareEnv, to: string, subject: string, text: string, html: string) {
    // Local development: print the message instead of sending, so you can test without a real inbox.
    // Never do this in production, where logs would expose one-time codes.
    if (env.NEXTJS_ENV === 'development') {
        console.log(`
[email:dev] To: ${to}
[email:dev] ${subject}
[email:dev] ${text}
`);
        return;
    }
    try {
        // Cloudflare Email Service, through the send_email binding in wrangler.jsonc.
        await env.EMAIL.send({ from: { email: env.EMAIL_SENDER, name: 'ExamGhost' }, to, subject, text, html });
    } catch (error) {
        // The code (for example E_SENDER_DOMAIN_NOT_AVAILABLE) says what to fix, so keep it in the log.
        const { code, message } = error as { code?: string; message?: string };
        throw new Error(`Cloudflare email failed: ${code ?? 'no code'} ${message ?? ''}`, { cause: error });
    }
}

const layout = (body: string) =>
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#101114">` +
    `<h2 style="margin:0 0 16px">ExamGhost</h2>${body}` +
    `<p style="color:#5E626B;font-size:13px">If you didn't request this, you can ignore this email.</p></div>`;

export function sendOtpEmail(env: CloudflareEnv, to: string, otp: string, minutes: number) {
    return sendMail(
        env,
        to,
        `${otp} is your ExamGhost verification code`,
        `Your ExamGhost verification code is ${otp}. It expires in ${minutes} minutes.`,
        layout(
            `<p>Your verification code is:</p>` +
                `<p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:16px 0">${otp}</p>` +
                `<p>It expires in ${minutes} minutes.</p>`
        )
    );
}

export function sendExistingAccountEmail(env: CloudflareEnv, to: string, signInUrl: string) {
    return sendMail(
        env,
        to,
        'You already have an ExamGhost account',
        `Someone tried to create an ExamGhost account with this email, but one already exists. Sign in here: ${signInUrl}`,
        layout(
            `<p>Someone tried to create an account with this email, but one already exists.</p>` +
                `<p><a href="${signInUrl}">Sign in to your account</a></p>`
        )
    );
}
