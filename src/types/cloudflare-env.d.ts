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
    }
}
