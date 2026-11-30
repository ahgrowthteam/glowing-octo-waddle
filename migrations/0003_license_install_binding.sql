-- One license key works in one extension installation. The first activation sets this;
-- creating a new key clears it.
alter table "subscription" add column "installId" text;
