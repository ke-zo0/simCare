-- Run once after guest-reports-migration.sql on an existing SIMCare database.
USE simcare;

ALTER TABLE support_tickets
  MODIFY COLUMN userId INT NULL,
  MODIFY COLUMN categoryId INT NULL;

CREATE TABLE IF NOT EXISTS guest_followups (
  guestFollowUpId INT AUTO_INCREMENT PRIMARY KEY,
  ticketId INT NOT NULL,
  message TEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticketId) REFERENCES support_tickets(ticketId) ON DELETE CASCADE
) ENGINE=InnoDB;
