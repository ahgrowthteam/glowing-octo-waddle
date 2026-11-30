-- Subscriptions (Stripe plans & licenses) and extension usage tracking.
create table if not exists "subscription" (
    "id" text not null primary key,
    "userId" text references "user" ("id") on delete set null,
    "email" text not null,
    "plan" text not null, -- 'free' | 'monthly' | 'yearly' | 'lifetime'
    "status" text not null, -- 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive'
    "licenseKey" text unique,
    "stripeCustomerId" text,
    "stripeSubscriptionId" text unique,
    "stripeCheckoutSessionId" text,
    "stripePriceId" text,
    "amountPaidCents" integer,
    "currency" text default 'usd',
    "currentPeriodEnd" text,
    "cancelAtPeriodEnd" integer not null default 0,
    "createdAt" text not null,
    "updatedAt" text not null
);

create index if not exists "subscription_userId_idx" on "subscription" ("userId");
create index if not exists "subscription_email_idx" on "subscription" ("email");
create index if not exists "subscription_customer_idx" on "subscription" ("stripeCustomerId");

create table if not exists "extension_usage" (
    "id" text not null primary key, -- 'user:<userId>' or 'ip:<ip>'
    "userId" text references "user" ("id") on delete set null,
    "email" text,
    "lastIp" text,
    "plan" text not null default 'free',
    "todayDate" text not null, -- YYYY-MM-DD (UTC)
    "todayCount" integer not null default 0,
    "totalCount" integer not null default 0,
    "lastModel" text,
    "lastUsedAt" text not null,
    "createdAt" text not null
);

create index if not exists "extension_usage_userId_idx" on "extension_usage" ("userId");
create index if not exists "extension_usage_email_idx" on "extension_usage" ("email");
create index if not exists "extension_usage_lastUsedAt_idx" on "extension_usage" ("lastUsedAt");
