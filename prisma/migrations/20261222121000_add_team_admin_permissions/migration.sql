-- Grant the new Team workspace permissions to existing roles so current admins
-- keep working without manual role edits. Idempotent: each permission is added
-- at most once. Administrators can still revoke any permission afterwards.
UPDATE "AdminRole"
SET "permissions" = ARRAY(
  SELECT DISTINCT permission
  FROM unnest(
    "permissions"
    || CASE
      WHEN "name" IN ('super_admin', 'admin', 'content_manager')
        THEN ARRAY['team.view', 'team.manage', 'team.publish']::TEXT[]
      WHEN "name" IN ('operations_manager', 'sales_manager', 'viewer')
        THEN ARRAY['team.view']::TEXT[]
      ELSE ARRAY[]::TEXT[]
    END
  ) AS permission
);
