import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins';
import { OTP_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth-constants';
import { sendExistingAccountEmail, sendInBackground, sendOtpEmail } from '@/lib/email';
import { getEmailRejection } from '@/lib/email-validation';
import { getEnv } from '@/lib/env';

const OTP_EXPIRES_IN_SECONDS = 10 * 60;

function createAuth(env: CloudflareEnv) {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env;

    return betterAuth({
        appName: 'ExamGhost',
        secret: env.BETTER_AUTH_SECRET,
        baseURL: env.BETTER_AUTH_URL,
        // Better Auth detects the D1 binding. Tables come from the SQL files in /migrations.
        database: env.DB,
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: true,
            minPasswordLength: PASSWORD_MIN_LENGTH,
            // Sign-up always reports success, so it can't be used to discover who has an account.
            // The real owner gets this email instead of a code.
            onExistingUserSignUp: async ({ user }) => {
                if (!user.emailVerified) return;
                const base = env.BETTER_AUTH_URL || 'http://localhost:3000';
                sendInBackground(sendExistingAccountEmail(env, user.email, new URL('/sign-in', base).toString()));
            },
        },
        emailVerification: {
            sendOnSignIn: true,
            autoSignInAfterVerification: true,
        },
        socialProviders:
            GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
                ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, prompt: 'select_account' } }
                : {},
        // Worker instances don't share memory, so the counters live in D1. Active in production.
        rateLimit: { storage: 'database' },
        advanced: {
            // Set by Cloudflare itself, so visitors can't spoof it.
            ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
            // The schema is managed by migrations, so don't re-check it on every request.
            database: { validateSchema: false },
        },
        hooks: {
            before: createAuthMiddleware(async (ctx) => {
                if (ctx.path !== '/sign-up/email') return;
                const email = typeof ctx.body?.email === 'string' ? ctx.body.email.toLowerCase() : '';
                if (!email) return;

                const rejection = await getEmailRejection(email);
                if (rejection) throw new APIError('BAD_REQUEST', { code: 'EMAIL_REJECTED', message: rejection });

                // An unverified account proves nothing about who owns the address. Replace it, otherwise
                // whoever registered first keeps their password on the account the real owner later verifies.
                const existing = await ctx.context.internalAdapter.findUserByEmail(email);
                if (existing && !existing.user.emailVerified) {
                    await ctx.context.internalAdapter.deleteUserSessions(existing.user.id);
                    await ctx.context.internalAdapter.deleteUser(existing.user.id);
                }
            }),
        },
        plugins: [
            emailOTP({
                otpLength: OTP_LENGTH,
                expiresIn: OTP_EXPIRES_IN_SECONDS,
                allowedAttempts: 3,
                storeOTP: 'hashed',
                // Verify email with a code instead of a link.
                overrideDefaultEmailVerification: true,
                // Accounts are only created through the sign-up form or Google.
                disableSignUp: true,
                sendVerificationOTP: async ({ email, otp }) => {
                    sendInBackground(sendOtpEmail(env, email, otp, OTP_EXPIRES_IN_SECONDS / 60));
                },
            }),
            nextCookies(), // must stay last
        ],
    });
}

/** Bindings only exist during a request, so build the instance per request instead of at import time. */
export function getAuth() {
    return createAuth(getEnv());
}
