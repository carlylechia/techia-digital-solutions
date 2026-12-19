-- AlterTable
ALTER TABLE "AdminUser"
  ADD COLUMN "passwordChangedAt" TIMESTAMP(3),
  ADD COLUMN "avatarUrl" TEXT,
  ADD COLUMN "avatarPublicId" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "jobTitle" TEXT,
  ADD COLUMN "bio" TEXT;

-- Grant the new AI dashboard permissions to every existing role so current
-- admins keep seeing every AI section until an administrator explicitly edits
-- the role. Also split CRM and buyer bonus-claims access out of the broad
-- "requests.manage" permission so each workspace area can be granted or
-- revoked independently without breaking existing roles.
UPDATE "AdminRole"
SET "permissions" = ARRAY(
  SELECT DISTINCT permission
  FROM unnest(
    "permissions"
    || ARRAY[
      'ai.conversations.view',
      'ai.leads.view',
      'ai.usage.view'
    ]::TEXT[]
    || CASE
      WHEN 'requests.manage' = ANY("permissions")
        THEN ARRAY['crm.manage', 'bonus_claims.manage']::TEXT[]
      ELSE ARRAY[]::TEXT[]
    END
  ) AS permission
);
