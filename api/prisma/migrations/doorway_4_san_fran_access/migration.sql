DO $$
DECLARE san_francisco_jurisdiction_id UUID;
BEGIN
SELECT j.id INTO san_francisco_jurisdiction_id
FROM jurisdictions j
WHERE j.name = 'San Francisco'
ORDER BY j.created_at ASC
LIMIT 1;

IF san_francisco_jurisdiction_id IS NOT NULL THEN
  INSERT INTO "_JurisdictionsToUserAccounts" ("A", "B")
  SELECT san_francisco_jurisdiction_id,
    ur.user_id
  FROM user_roles ur
  WHERE ur.role = 'admin';
END IF;
END $$;