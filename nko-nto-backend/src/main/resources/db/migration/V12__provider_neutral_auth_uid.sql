ALTER TABLE app_user RENAME COLUMN firebase_uid TO auth_uid;

-- Let a user be re-linked to a new identity provider by updating app_user.auth_uid
ALTER TABLE invitation DROP CONSTRAINT invitation_created_by_fkey;
ALTER TABLE invitation ADD CONSTRAINT invitation_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES app_user(auth_uid) ON UPDATE CASCADE;
