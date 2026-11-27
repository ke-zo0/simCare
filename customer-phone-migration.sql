-- Apply once to an older SIMCare database.
USE simcare;
ALTER TABLE users ADD COLUMN phoneNumber VARCHAR(16) NULL UNIQUE AFTER email;
