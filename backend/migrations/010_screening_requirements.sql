ALTER TABLE jobs ADD COLUMN screening_requirements TEXT NULL;
GRANT UPDATE (screening_requirements) ON rolewise.jobs TO 'rolewise'@'localhost';
