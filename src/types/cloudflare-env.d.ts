import type { D1Database, SendEmail } from '@cloudflare/workers-types';

declare global {
    interface CloudflareEnv {
        DB: D1Database;
        NEXTJS_ENV?: string;
        BETTER_AUTH_SECRET: string;
        BETTER_AUTH_URL: string;
        GOOGLE_CLIENT_ID?: string;
        GOOGLE_CLIENT_SECRET?: string;
        EMAIL: SendEmail;
        EMAIL_SENDER: string;
        GEMINI_API_KEY?: string;
        STRIPE_SECRET_KEY?: string;
        STRIPE_WEBHOOK_SECRET?: string;
        STRIPE_PRICE_MONTHLY?: string;
        STRIPE_PRICE_YEARLY?: string;
        STRIPE_PRICE_LIFETIME?: string;
        ADMIN_SECRET?: string;
        /** Comma-separated Chrome extension IDs allowed to sign in through the website. */
        EXTENSION_IDS?: string;
    }
}
