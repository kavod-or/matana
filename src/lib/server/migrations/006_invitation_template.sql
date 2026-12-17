ALTER TABLE groups ADD COLUMN invitation_template TEXT
  CHECK (invitation_template IS NULL OR length(invitation_template) <= 2000);
