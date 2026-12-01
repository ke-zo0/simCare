-- Run once on an existing SIMCare database to allow guest reports.
USE simcare;

ALTER TABLE support_tickets
  MODIFY COLUMN userId INT NULL,
  ADD COLUMN guestPhone VARCHAR(16) NULL AFTER userId;
