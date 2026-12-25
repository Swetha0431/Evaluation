CREATE TABLE candidate_rejections (
    upload_id BIGINT NOT NULL PRIMARY KEY,
    rejected BOOLEAN NOT NULL,
    decided_by BIGINT NOT NULL,
    decided_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    email_status VARCHAR(20) NULL,
    email_updated_at TIMESTAMP NULL,
    FOREIGN KEY (upload_id) REFERENCES resume_uploads(id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE ON rolewise.candidate_rejections TO 'rolewise'@'localhost';
