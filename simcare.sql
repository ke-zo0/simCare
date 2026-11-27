-- SIMCare MySQL schema export. Import into an empty database.
CREATE DATABASE IF NOT EXISTS simcare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE simcare;

CREATE TABLE IF NOT EXISTS users (
  userId INT AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phoneNumber VARCHAR(16) NULL UNIQUE,
  passwordHash VARCHAR(161) NOT NULL,
  role ENUM('Customer','Staff','Admin') NOT NULL DEFAULT 'Customer'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issue_categories (
  categoryId INT AUTO_INCREMENT PRIMARY KEY,
  categoryName VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS support_tickets (
  ticketId INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NULL,
  guestPhone VARCHAR(16) NULL,
  categoryId INT NULL,
  assignedStaffId INT NULL,
  subject VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('Pending','In Progress','Resolved') NOT NULL DEFAULT 'Pending',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(userId) ON DELETE RESTRICT,
  FOREIGN KEY (categoryId) REFERENCES issue_categories(categoryId) ON DELETE RESTRICT,
  FOREIGN KEY (assignedStaffId) REFERENCES users(userId) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guest_followups (
  guestFollowUpId INT AUTO_INCREMENT PRIMARY KEY,
  ticketId INT NOT NULL,
  message TEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticketId) REFERENCES support_tickets(ticketId) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS staff_responses (
  responseId INT AUTO_INCREMENT PRIMARY KEY,
  ticketId INT NOT NULL,
  staffId INT NOT NULL,
  message TEXT NOT NULL,
  respondedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticketId) REFERENCES support_tickets(ticketId) ON DELETE CASCADE,
  FOREIGN KEY (staffId) REFERENCES users(userId) ON DELETE RESTRICT
) ENGINE=InnoDB;


-- Starter categories shared by the customer and guest forms.
INSERT INTO issue_categories (categoryName) VALUES
  ('Lost or stolen SIM'),
  ('SIM activation'),
  ('SIM registration'),
  ('Blocked or invalid SIM'),
  ('No signal or mobile data'),
  ('Calls or text messages'),
  ('Load or promo issue'),
  ('Other')
ON DUPLICATE KEY UPDATE categoryId = categoryId;
