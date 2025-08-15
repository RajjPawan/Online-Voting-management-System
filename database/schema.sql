-- E-JanMat Digital Voting System Database Schema
-- Created for comprehensive voting system with constituency-based voting

-- Drop existing tables if they exist (for development)
DROP TABLE IF EXISTS votes;
DROP TABLE IF EXISTS candidates;
DROP TABLE IF EXISTS elections;
DROP TABLE IF EXISTS voters;
DROP TABLE IF EXISTS constituencies;
DROP TABLE IF EXISTS admin_users;

-- Create Constituencies table
CREATE TABLE constituencies (
    constituency_id INT PRIMARY KEY AUTO_INCREMENT,
    constituency_name VARCHAR(100) NOT NULL UNIQUE,
    constituency_code VARCHAR(10) NOT NULL UNIQUE,
    state VARCHAR(50) NOT NULL,
    district VARCHAR(50) NOT NULL,
    total_registered_voters INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Elections table
CREATE TABLE elections (
    election_id INT PRIMARY KEY AUTO_INCREMENT,
    election_name VARCHAR(200) NOT NULL,
    election_type ENUM('General', 'State', 'Local', 'By-Election') NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('Scheduled', 'Active', 'Completed', 'Cancelled') DEFAULT 'Scheduled',
    description TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_election_dates (start_date, end_date),
    INDEX idx_election_status (status)
);

-- Create Admin Users table
CREATE TABLE admin_users (
    admin_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('Super Admin', 'Admin', 'Election Officer') DEFAULT 'Admin',
    phone VARCHAR(15),
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Voters table with constituency mapping
CREATE TABLE voters (
    voter_id INT PRIMARY KEY AUTO_INCREMENT,
    epic_number VARCHAR(20) NOT NULL UNIQUE, -- Electoral Photo Identity Card number
    first_name VARCHAR(50) NOT NULL,
    middle_name VARCHAR(50),
    last_name VARCHAR(50) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(15) NOT NULL,
    address_line1 VARCHAR(200) NOT NULL,
    address_line2 VARCHAR(200),
    city VARCHAR(50) NOT NULL,
    state VARCHAR(50) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    constituency_id INT NOT NULL,
    id_proof_type ENUM('Aadhaar', 'PAN', 'Passport', 'Driving License') NOT NULL,
    id_proof_number VARCHAR(50) NOT NULL,
    profile_photo_path VARCHAR(500),
    id_proof_path VARCHAR(500),
    registration_status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    approved_by INT NULL,
    approved_at TIMESTAMP NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (constituency_id) REFERENCES constituencies(constituency_id) ON DELETE RESTRICT,
    FOREIGN KEY (approved_by) REFERENCES admin_users(admin_id) ON DELETE SET NULL,
    INDEX idx_voter_constituency (constituency_id),
    INDEX idx_voter_status (registration_status),
    INDEX idx_voter_epic (epic_number)
);

-- Create Candidates table with constituency and election mapping
CREATE TABLE candidates (
    candidate_id INT PRIMARY KEY AUTO_INCREMENT,
    candidate_name VARCHAR(100) NOT NULL,
    party_name VARCHAR(100) NOT NULL,
    party_symbol VARCHAR(100),
    constituency_id INT NOT NULL,
    election_id INT NOT NULL,
    candidate_photo_path VARCHAR(500),
    biography TEXT,
    age INT,
    education VARCHAR(200),
    profession VARCHAR(100),
    criminal_cases INT DEFAULT 0,
    assets_declared DECIMAL(15,2),
    contact_email VARCHAR(100),
    contact_phone VARCHAR(15),
    status ENUM('Active', 'Withdrawn', 'Disqualified') DEFAULT 'Active',
    nomination_date DATE,
    withdrawal_date DATE NULL,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (constituency_id) REFERENCES constituencies(constituency_id) ON DELETE RESTRICT,
    FOREIGN KEY (election_id) REFERENCES elections(election_id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES admin_users(admin_id) ON DELETE SET NULL,
    UNIQUE KEY unique_candidate_election (candidate_name, constituency_id, election_id),
    INDEX idx_candidate_constituency (constituency_id),
    INDEX idx_candidate_election (election_id),
    INDEX idx_candidate_status (status)
);

-- Create Votes table
CREATE TABLE votes (
    vote_id INT PRIMARY KEY AUTO_INCREMENT,
    voter_id INT NOT NULL,
    candidate_id INT NOT NULL,
    election_id INT NOT NULL,
    constituency_id INT NOT NULL,
    vote_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    is_valid BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (voter_id) REFERENCES voters(voter_id) ON DELETE RESTRICT,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id) ON DELETE RESTRICT,
    FOREIGN KEY (election_id) REFERENCES elections(election_id) ON DELETE RESTRICT,
    FOREIGN KEY (constituency_id) REFERENCES constituencies(constituency_id) ON DELETE RESTRICT,
    UNIQUE KEY unique_voter_election (voter_id, election_id),
    INDEX idx_vote_election (election_id),
    INDEX idx_vote_constituency (constituency_id),
    INDEX idx_vote_timestamp (vote_timestamp)
);

-- Insert sample constituencies
INSERT INTO constituencies (constituency_name, constituency_code, state, district) VALUES
('Mumbai North', 'MH01', 'Maharashtra', 'Mumbai'),
('Mumbai South', 'MH02', 'Maharashtra', 'Mumbai'),
('Delhi Central', 'DL01', 'Delhi', 'Central Delhi'),
('Delhi East', 'DL02', 'Delhi', 'East Delhi'),
('Bangalore North', 'KA01', 'Karnataka', 'Bangalore Urban'),
('Bangalore South', 'KA02', 'Karnataka', 'Bangalore Urban'),
('Chennai Central', 'TN01', 'Tamil Nadu', 'Chennai'),
('Chennai South', 'TN02', 'Tamil Nadu', 'Chennai'),
('Kolkata North', 'WB01', 'West Bengal', 'Kolkata'),
('Kolkata South', 'WB02', 'West Bengal', 'Kolkata');

-- Insert default admin user (password: admin123 - should be changed in production)
INSERT INTO admin_users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@ejanmat.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', 'Super Admin'),
('election_officer', 'officer@ejanmat.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Election Officer', 'Election Officer');

-- Insert sample election
INSERT INTO elections (election_name, election_type, start_date, end_date, start_time, end_time, status, description, created_by) VALUES
('General Election 2024', 'General', '2024-04-15', '2024-04-15', '08:00:00', '18:00:00', 'Scheduled', 'General Election for Lok Sabha 2024', 1);

-- Create indexes for better performance
CREATE INDEX idx_voters_name ON voters(first_name, last_name);
CREATE INDEX idx_candidates_name ON candidates(candidate_name);
CREATE INDEX idx_candidates_party ON candidates(party_name);

-- Create views for common queries
CREATE VIEW active_elections AS
SELECT * FROM elections 
WHERE status = 'Active' OR (status = 'Scheduled' AND start_date >= CURDATE());

CREATE VIEW constituency_stats AS
SELECT 
    c.constituency_id,
    c.constituency_name,
    c.constituency_code,
    COUNT(DISTINCT v.voter_id) as total_voters,
    COUNT(DISTINCT ca.candidate_id) as total_candidates
FROM constituencies c
LEFT JOIN voters v ON c.constituency_id = v.constituency_id AND v.registration_status = 'Approved'
LEFT JOIN candidates ca ON c.constituency_id = ca.constituency_id AND ca.status = 'Active'
GROUP BY c.constituency_id, c.constituency_name, c.constituency_code;

CREATE VIEW election_results AS
SELECT 
    e.election_id,
    e.election_name,
    c.constituency_id,
    c.constituency_name,
    ca.candidate_id,
    ca.candidate_name,
    ca.party_name,
    COUNT(v.vote_id) as vote_count
FROM elections e
JOIN constituencies c ON 1=1
JOIN candidates ca ON ca.election_id = e.election_id AND ca.constituency_id = c.constituency_id
LEFT JOIN votes v ON v.candidate_id = ca.candidate_id AND v.election_id = e.election_id
WHERE ca.status = 'Active' AND v.is_valid = TRUE
GROUP BY e.election_id, c.constituency_id, ca.candidate_id
ORDER BY e.election_id, c.constituency_id, vote_count DESC;
