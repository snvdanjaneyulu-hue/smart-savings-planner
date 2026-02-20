-- Create database
CREATE DATABASE IF NOT EXISTS smart_savings;
USE smart_savings;

-- Users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User profiles table
CREATE TABLE user_profiles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    full_name VARCHAR(100),
    occupation VARCHAR(100),
    monthly_income DECIMAL(15,2) DEFAULT 0,
    monthly_expenses DECIMAL(15,2) DEFAULT 0,
    savings_goal DECIMAL(15,2) DEFAULT 0,
    target_period INT COMMENT 'Target period in months',
    currency VARCHAR(10) DEFAULT 'USD',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Savings goals table
CREATE TABLE savings_goals (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    goal_name VARCHAR(100) NOT NULL,
    target_amount DECIMAL(15,2) NOT NULL,
    current_amount DECIMAL(15,2) DEFAULT 0,
    target_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Savings suggestions table
CREATE TABLE savings_suggestions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    suggestion_text TEXT NOT NULL,
    category VARCHAR(50),
    potential_savings DECIMAL(15,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert occupation-based suggestions
INSERT INTO savings_suggestions (category, suggestion_text) VALUES
('Technology', 'Consider investing in tech stocks and mutual funds for long-term growth'),
('Technology', 'Look into employer-sponsored 401(k) matching programs'),
('Healthcare', 'Explore Health Savings Account (HSA) for tax advantages'),
('Healthcare', 'Consider disability insurance to protect your income'),
('Education', 'Look into 529 college savings plans for education expenses'),
('Education', 'Explore teacher retirement programs and pension plans'),
('Business', 'Consider SEP IRA for self-employed retirement savings'),
('Business', 'Look into business expense deductions and write-offs'),
('Retail', 'Create an emergency fund for seasonal income fluctuations'),
('Retail', 'Consider retail-specific investment options and REITs'),
('Manufacturing', 'Look into union retirement benefits and pension plans'),
('Manufacturing', 'Consider investing in industrial sector ETFs');