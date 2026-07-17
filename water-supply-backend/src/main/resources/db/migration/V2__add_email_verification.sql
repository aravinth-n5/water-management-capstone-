-- Safe procedure to add status column if it doesn't exist
DROP PROCEDURE IF EXISTS add_status_column;

DELIMITER //
CREATE PROCEDURE add_status_column()
BEGIN
    IF NOT EXISTS (
        SELECT * FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'users' 
          AND COLUMN_NAME = 'status'
    ) THEN
        ALTER TABLE users ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'UNVERIFIED';
    END IF;
END //
DELIMITER ;

CALL add_status_column();
DROP PROCEDURE add_status_column;

-- Set all existing users to VERIFIED so they don't get locked out
UPDATE users SET status = 'VERIFIED';

-- Create email_verifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS email_verifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_email_verifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
