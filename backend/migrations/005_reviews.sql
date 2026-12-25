CREATE TABLE IF NOT EXISTS resume_reviews (
  upload_id BIGINT PRIMARY KEY,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('ready','reviewed','correction') NOT NULL,
  evidence JSON NOT NULL,
  model VARCHAR(100) NOT NULL,
  notes VARCHAR(2000) NOT NULL DEFAULT '',
  reviewer_id BIGINT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (upload_id) REFERENCES resume_uploads(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES members(id)
);
GRANT SELECT, INSERT, UPDATE ON rolewise.resume_reviews TO 'rolewise'@'localhost';
