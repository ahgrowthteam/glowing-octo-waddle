-- Extension sign-in. The user is the primary key, so an account is signed in to one extension at a
-- time: signing in again replaces the row. Only hashes of tokens and codes are stored.
create table "extension_session" (
    "userId" text not null primary key references "user" ("id") on delete cascade,
    "tokenHash" text not null unique,
    "createdAt" text not null,
    "expiresAt" text not null
);

-- Short-lived, single-use codes that hand a website sign-in over to the extension.
create table "extension_auth_code" (
    "codeHash" text not null primary key,
    "userId" text not null references "user" ("id") on delete cascade,
    "codeChallenge" text not null,
    "expiresAt" text not null
);
