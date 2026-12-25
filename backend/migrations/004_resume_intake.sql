CREATE TABLE IF NOT EXISTS resume_uploads (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  job_id BIGINT NOT NULL,
  checksum BINARY(32) NOT NULL,
  bytes_used INT UNSIGNED NOT NULL,
  provider ENUM('local','s3') NOT NULL,
  object_key VARCHAR(240) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY job_content (job_id,checksum),
  FOREIGN KEY (job_id) REFERENCES jobs(id)
);
GRANT SELECT, INSERT ON rolewise.resume_uploads TO 'rolewise'@'localhost';
