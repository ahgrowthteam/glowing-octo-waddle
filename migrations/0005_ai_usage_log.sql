-- One row per successful AI answer: tokens used and the estimated cost, so the admin page can
-- show usage by user, model and day. Cost is stored in millionths of a US dollar.
create table "ai_usage_log" (
    "id" text not null primary key,
    "userId" text,
    "email" text,
    "model" text not null,
    "promptTokens" integer not null default 0,
    "outputTokens" integer not null default 0,
    "thinkingTokens" integer not null default 0,
    "totalTokens" integer not null default 0,
    "costMicros" integer not null default 0,
    "createdAt" text not null
);
create index "ai_usage_log_createdAt_idx" on "ai_usage_log" ("createdAt");
create index "ai_usage_log_userId_idx" on "ai_usage_log" ("userId");
