import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getEnv } from '@/lib/env';
import { isPaidPlanId } from '@/lib/plans';
import { isSameOrigin } from '@/lib/same-origin';
import {
    getUserSubscription,
    grantPlan,
    hasLiveStripeSubscription,
    resetTodayUsage,
    revokePlan,
    rotateLicenseKey,
} from '@/lib/subscriptions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail(error: string, status: number) {
    return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(req: NextRequest) {
    if (!isSameOrigin(req)) return fail('Origin not allowed.', 403);
    if (!(await isAdminAuthenticated())) return fail('Unauthorized.', 401);

    let body: { action?: unknown; userId?: unknown; plan?: unknown };
    try {
        body = (await req.json()) as typeof body;
    } catch {
        return fail('Invalid JSON body.', 400);
    }
    if (typeof body?.userId !== 'string' || !body.userId) return fail('Missing userId.', 400);

    const user = await getEnv()
        .DB.prepare(`SELECT "id", "email" FROM "user" WHERE "id" = ?1 LIMIT 1`)
        .bind(body.userId)
        .first<{ id: string; email: string }>();
    if (!user) return fail('User not found.', 404);

    const sub = await getUserSubscription(user.id, user.email);
    // Changing only our database would leave Stripe charging the customer.
    const stripeOwned = 'This user is billed by Stripe. Cancel the subscription in the Stripe Dashboard first.';

    switch (body.action) {
        case 'grant':
            if (!isPaidPlanId(body.plan)) return fail('Choose monthly, yearly, or lifetime.', 400);
            if (hasLiveStripeSubscription(sub)) return fail(stripeOwned, 409);
            await grantPlan({ userId: user.id, email: user.email, plan: body.plan, existing: sub });
            break;
        case 'revoke':
            if (!sub) return fail('This user has no plan to revoke.', 404);
            if (hasLiveStripeSubscription(sub)) return fail(stripeOwned, 409);
            await revokePlan(sub.id);
            break;
        case 'rotate-key':
            if (!sub) return fail('This user has no license key.', 404);
            await rotateLicenseKey(sub.id);
            break;
        case 'reset-usage':
            await resetTodayUsage(user.id, user.email);
            break;
        default:
            return fail('Unknown action.', 400);
    }

    return NextResponse.json({ ok: true });
}
