import { getEnv } from '@/lib/env';
import type { PaidPlanId } from '@/lib/plans';

const STRIPE_API_BASE = 'https://api.stripe.com/v1';

export interface StripeEnvConfig {
    secretKey: string;
    webhookSecret: string;
    priceIds: Record<PaidPlanId, string>;
}

export function getStripeConfig(): StripeEnvConfig {
    let env: Partial<CloudflareEnv> = {};
    try {
        env = getEnv();
    } catch {
        // Fallback outside Cloudflare request context
    }

    return {
        secretKey: (env.STRIPE_SECRET_KEY ?? process.env.STRIPE_SECRET_KEY ?? '').trim(),
        webhookSecret: (env.STRIPE_WEBHOOK_SECRET ?? process.env.STRIPE_WEBHOOK_SECRET ?? '').trim(),
        priceIds: {
            monthly: (env.STRIPE_PRICE_MONTHLY ?? process.env.STRIPE_PRICE_MONTHLY ?? '').trim(),
            yearly: (env.STRIPE_PRICE_YEARLY ?? process.env.STRIPE_PRICE_YEARLY ?? '').trim(),
            lifetime: (env.STRIPE_PRICE_LIFETIME ?? process.env.STRIPE_PRICE_LIFETIME ?? '').trim(),
        },
    };
}

function encodeForm(params: Record<string, string | number | boolean | undefined>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') {
            search.append(key, String(value));
        }
    }
    return search.toString();
}

export async function stripeRequest<T>(
    path: string,
    secretKey: string,
    options: { method?: 'GET' | 'POST'; params?: Record<string, string | number | boolean | undefined> } = {}
): Promise<T> {
    const method = options.method ?? 'GET';
    const response = await fetch(`${STRIPE_API_BASE}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${secretKey}`,
            ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
        },
        body: method === 'POST' && options.params ? encodeForm(options.params) : undefined,
    });

    const data = (await response.json()) as T & { error?: { message?: string } };
    if (!response.ok) {
        throw new Error(data.error?.message || `Stripe API error (${response.status})`);
    }
    return data;
}

export async function createCheckoutSession(opts: {
    secretKey: string;
    priceId: string;
    plan: PaidPlanId;
    mode: 'subscription' | 'payment';
    userId: string;
    email: string;
    customerId?: string | null;
    successUrl: string;
    cancelUrl: string;
}): Promise<{ id: string; url: string }> {
    const params: Record<string, string | number | boolean | undefined> = {
        mode: opts.mode,
        'line_items[0][price]': opts.priceId,
        'line_items[0][quantity]': 1,
        success_url: opts.successUrl,
        cancel_url: opts.cancelUrl,
        client_reference_id: opts.userId,
        'metadata[userId]': opts.userId,
        'metadata[email]': opts.email,
        'metadata[plan]': opts.plan,
        allow_promotion_codes: true,
    };

    if (opts.customerId) {
        params.customer = opts.customerId;
    } else {
        params.customer_email = opts.email;
    }

    if (opts.mode === 'subscription') {
        params['subscription_data[metadata][userId]'] = opts.userId;
        params['subscription_data[metadata][email]'] = opts.email;
        params['subscription_data[metadata][plan]'] = opts.plan;
    } else {
        params.customer_creation = opts.customerId ? undefined : 'always';
    }

    return stripeRequest<{ id: string; url: string }>('/checkout/sessions', opts.secretKey, {
        method: 'POST',
        params,
    });
}

export async function createBillingPortalSession(opts: {
    secretKey: string;
    customerId: string;
    returnUrl: string;
}): Promise<{ url: string }> {
    return stripeRequest<{ url: string }>('/billing_portal/sessions', opts.secretKey, {
        method: 'POST',
        params: {
            customer: opts.customerId,
            return_url: opts.returnUrl,
        },
    });
}

function timingSafeEqualHex(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

export async function verifyStripeWebhookSignature(
    rawBody: string,
    signatureHeader: string | null,
    webhookSecret: string
): Promise<boolean> {
    if (!signatureHeader || !webhookSecret) return false;

    const parts = signatureHeader.split(',').map((p) => p.trim());
    let timestamp = '';
    const signatures: string[] = [];

    for (const part of parts) {
        const [k, v] = part.split('=');
        if (k === 't' && v) timestamp = v;
        if (k === 'v1' && v) signatures.push(v);
    }

    if (!timestamp || signatures.length === 0) return false;

    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
        return false;
    }

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(webhookSecret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`));
    const expectedHex = Array.from(new Uint8Array(mac))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

    return signatures.some((sig) => timingSafeEqualHex(sig.toLowerCase(), expectedHex.toLowerCase()));
}
