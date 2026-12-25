ALTER TABLE members
    MODIFY role ENUM('recruiter','reviewer','org_admin') NOT NULL,
    ADD COLUMN full_name VARCHAR(160) NULL,
    ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN created_at TIMESTAMP NULL DEFAULT NULL;
GRANT INSERT (name) ON rolewise.organizations TO 'rolewise'@'localhost';
GRANT INSERT (org_id,full_name,email,password_hash,role,created_at) ON rolewise.members TO 'rolewise'@'localhost';
