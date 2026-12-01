-- Student Placement Management System Schema
CREATE DATABASE IF NOT EXISTS placement_ivilam DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE placement_ivilam;

-- Disable FK checks for drop/create
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS student_careers;
DROP TABLE IF EXISTS careers;
DROP TABLE IF EXISTS placement_applications;
DROP TABLE IF EXISTS placement_drives;
DROP TABLE IF EXISTS kyc_records;
DROP TABLE IF EXISTS kyc_document_types;
DROP TABLE IF EXISTS registration_tokens;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS trainers;
DROP TABLE IF EXISTS colleges;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- Roles table
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO roles (id, name, display_name) VALUES
(1, 'admin', 'System Administrator'),
(2, 'staff', 'Staff / Sub Admin'),
(3, 'college', 'Vendor / College'),
(4, 'trainer', 'Trainer'),
(5, 'student', 'Student');

-- Core Users table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unique_id VARCHAR(50) NOT NULL UNIQUE,
    username VARCHAR(100) NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL,
    status ENUM('active', 'inactive', 'pending') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_role (role),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Staff table
CREATE TABLE staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    staff_id VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    department VARCHAR(100) DEFAULT 'Placement Cell',
    designation VARCHAR(100) DEFAULT 'Placement Coordinator',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_staff_id (staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Colleges table (Vendor / College)
CREATE TABLE colleges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    college_id VARCHAR(50) NOT NULL UNIQUE,
    staff_id INT NOT NULL,
    college_name VARCHAR(200) NOT NULL,
    college_code VARCHAR(50) NOT NULL,
    affiliation VARCHAR(150) NULL,
    university VARCHAR(150) NULL,
    address TEXT NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    pincode VARCHAR(20) NULL,
    contact_person VARCHAR(150) NULL,
    contact_number VARCHAR(20) NULL,
    email VARCHAR(150) NOT NULL,
    website VARCHAR(150) NULL,
    establishment_year INT NULL,
    principal_name VARCHAR(150) NULL,
    placement_officer VARCHAR(150) NULL,
    placement_officer_phone VARCHAR(20) NULL,
    placement_officer_email VARCHAR(150) NULL,
    gst_number VARCHAR(50) NULL,
    pan_number VARCHAR(50) NULL,
    agreement_file VARCHAR(255) NULL,
    agreement_filename VARCHAR(255) NULL,
    agreement_uploaded_at DATETIME NULL,
    kyc_status ENUM('not_submitted', 'pending', 'verified', 'rejected') DEFAULT 'pending',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_college_staff (staff_id),
    INDEX idx_college_id (college_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Trainers table
CREATE TABLE trainers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    trainer_id VARCHAR(50) NOT NULL UNIQUE,
    college_id INT NOT NULL,
    staff_id INT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    gender VARCHAR(20) NULL,
    dob DATE NULL,
    mobile VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL,
    address TEXT NULL,
    qualification VARCHAR(150) NULL,
    specialization VARCHAR(150) NULL,
    experience VARCHAR(50) NULL,
    joining_date DATE NULL,
    skills TEXT NULL,
    certifications TEXT NULL,
    kyc_status ENUM('not_submitted', 'pending', 'verified', 'rejected') DEFAULT 'pending',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_trainer_college (college_id),
    INDEX idx_trainer_staff (staff_id),
    INDEX idx_trainer_id (trainer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Students table
CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    student_id VARCHAR(50) NOT NULL UNIQUE,
    trainer_id INT NOT NULL,
    college_id INT NOT NULL,
    staff_id INT NOT NULL,
    -- Personal details
    full_name VARCHAR(150) NOT NULL,
    profile_photo VARCHAR(255) NULL,
    gender VARCHAR(20) NULL,
    dob DATE NULL,
    blood_group VARCHAR(10) NULL,
    aadhar_number VARCHAR(50) NULL,
    mobile VARCHAR(20) NOT NULL,
    alt_mobile VARCHAR(20) NULL,
    email VARCHAR(150) NOT NULL,
    address TEXT NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    pincode VARCHAR(20) NULL,
    -- Academic details
    department VARCHAR(100) NULL,
    course VARCHAR(100) NULL,
    degree VARCHAR(100) NULL,
    specialization VARCHAR(100) NULL,
    register_number VARCHAR(100) NULL,
    admission_number VARCHAR(100) NULL,
    academic_year VARCHAR(50) NULL,
    year_of_study VARCHAR(20) NULL,
    semester VARCHAR(20) NULL,
    cgpa DECIMAL(4,2) DEFAULT 0.00,
    percentage DECIMAL(5,2) DEFAULT 0.00,
    sslc_percentage DECIMAL(5,2) DEFAULT 0.00,
    hsc_percentage DECIMAL(5,2) DEFAULT 0.00,
    diploma_percentage DECIMAL(5,2) DEFAULT 0.00,
    backlogs INT DEFAULT 0,
    -- Skills & Projects
    technical_skills TEXT NULL,
    soft_skills TEXT NULL,
    languages TEXT NULL,
    tools TEXT NULL,
    certifications TEXT NULL,
    projects TEXT NULL,
    internships TEXT NULL,
    resume_path VARCHAR(255) NULL,
    -- Placement details
    placement_status ENUM('unplaced', 'eligible', 'in_process', 'placed', 'not_eligible') DEFAULT 'eligible',
    preferred_job_role VARCHAR(150) NULL,
    preferred_location VARCHAR(150) NULL,
    expected_salary VARCHAR(50) NULL,
    placed_company VARCHAR(150) NULL,
    placed_package VARCHAR(50) NULL,
    placed_date DATE NULL,
    -- KYC
    kyc_status ENUM('not_submitted', 'pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (trainer_id) REFERENCES trainers(id) ON DELETE CASCADE,
    FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_student_trainer (trainer_id),
    INDEX idx_student_college (college_id),
    INDEX idx_student_staff (staff_id),
    INDEX idx_student_id (student_id),
    INDEX idx_placement_status (placement_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Registration Tokens table
CREATE TABLE registration_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(100) NOT NULL UNIQUE,
    target_role ENUM('staff', 'college', 'trainer', 'student') NOT NULL,
    creator_id INT NOT NULL,
    parent_entity_id INT NULL,
    is_used TINYINT(1) DEFAULT 0,
    status ENUM('active', 'used', 'disabled', 'expired') DEFAULT 'active',
    expires_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- KYC Document Types configuration
CREATE TABLE kyc_document_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    target_role ENUM('college', 'trainer', 'student') NOT NULL,
    document_name VARCHAR(150) NOT NULL,
    document_code VARCHAR(50) NOT NULL,
    is_required TINYINT(1) DEFAULT 1,
    description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO kyc_document_types (target_role, document_name, document_code, is_required, description) VALUES
('student', 'Aadhaar / Gov ID Card', 'gov_id', 1, 'Government issued identity proof'),
('student', 'College ID Card', 'student_id_card', 1, 'Valid college student identity card'),
('student', '10th Marksheet', 'sslc_cert', 1, 'Secondary school leaving certificate'),
('student', '12th / Diploma Certificate', 'hsc_cert', 1, 'Higher secondary certificate or diploma mark list'),
('student', 'Degree Marksheet / Transcript', 'degree_cert', 1, 'Latest semester consolidated transcript'),
('student', 'Student Resume', 'resume', 1, 'Updated PDF resume'),
('trainer', 'Government ID Proof', 'gov_id', 1, 'Aadhaar / PAN / Passport'),
('trainer', 'Highest Qualification Certificate', 'qualification_cert', 1, 'Degree or master certificate'),
('trainer', 'Experience Certificate', 'experience_cert', 1, 'Past experience letter'),
('college', 'College Registration Certificate', 'registration_cert', 1, 'Government or AICTE registration document'),
('college', 'University Affiliation Letter', 'affiliation_letter', 1, 'Current affiliation approval document');

-- KYC Records
CREATE TABLE kyc_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kyc_id VARCHAR(50) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    role VARCHAR(50) NOT NULL,
    doc_type_code VARCHAR(50) NOT NULL,
    document_name VARCHAR(150) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    doc_number VARCHAR(100) NULL,
    status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending',
    rejection_reason TEXT NULL,
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_kyc_user (user_id),
    INDEX idx_kyc_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Placement Drives / Job Postings
CREATE TABLE placement_drives (
    id INT AUTO_INCREMENT PRIMARY KEY,
    drive_id VARCHAR(50) NOT NULL UNIQUE,
    company_name VARCHAR(150) NOT NULL,
    job_role VARCHAR(150) NOT NULL,
    category VARCHAR(100) DEFAULT 'IT',
    designation VARCHAR(150) NULL,
    job_description TEXT NULL,
    required_skills TEXT NULL,
    eligibility_criteria TEXT NULL,
    min_cgpa DECIMAL(4,2) DEFAULT 0.00,
    max_backlogs INT DEFAULT 0,
    salary_ctc VARCHAR(100) NOT NULL,
    min_salary VARCHAR(50) DEFAULT '300000',
    max_salary VARCHAR(50) DEFAULT '600000',
    working_hours VARCHAR(100) DEFAULT '9 AM - 6 PM',
    job_location VARCHAR(150) NOT NULL,
    job_type VARCHAR(50) DEFAULT 'Full Time',
    interview_mode VARCHAR(50) DEFAULT 'Online',
    qualification VARCHAR(150) DEFAULT 'Any',
    min_experience INT DEFAULT 0,
    max_experience INT DEFAULT 0,
    apply_code VARCHAR(100) NULL,
    apply_link VARCHAR(255) NULL,
    apply_guide TEXT NULL,
    interview_date DATE NULL,
    application_deadline DATE NOT NULL,
    vacancies INT DEFAULT 1,
    selection_process TEXT NULL,
    status ENUM('draft', 'open', 'applications_open', 'shortlisted', 'interview', 'selected', 'closed') DEFAULT 'open',
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_drive_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Placement Applications
CREATE TABLE placement_applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    drive_id INT NOT NULL,
    student_id INT NOT NULL,
    application_status ENUM('applied', 'shortlisted', 'interview_scheduled', 'selected', 'rejected') DEFAULT 'applied',
    feedback TEXT NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (drive_id) REFERENCES placement_drives(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY unique_student_drive (drive_id, student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Careers table
CREATE TABLE careers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    career_id VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(100) DEFAULT 'IT',
    designation VARCHAR(150) NULL,
    description TEXT NULL,
    required_skills TEXT NULL,
    eligibility TEXT NULL,
    min_salary VARCHAR(50) NULL,
    max_salary VARCHAR(50) NULL,
    apply_code VARCHAR(100) NULL,
    apply_link VARCHAR(255) NULL,
    apply_guide TEXT NULL,
    job_roles TEXT NULL,
    recommended_courses TEXT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Student Careers Mapping
CREATE TABLE student_careers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    career_id INT NOT NULL,
    match_percentage DECIMAL(5,2) DEFAULT 85.00,
    status ENUM('recommended', 'enrolled', 'completed') DEFAULT 'recommended',
    mapped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info',
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Activity Logs
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    role VARCHAR(50) NULL,
    action VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    ip_address VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_logs_user (user_id),
    INDEX idx_logs_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Student Feedbacks
CREATE TABLE IF NOT EXISTS student_feedbacks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    feedback_id VARCHAR(50) NOT NULL UNIQUE,
    student_id INT NULL,
    student_code VARCHAR(50) NULL,
    candidate_name VARCHAR(150) NOT NULL,
    program_name VARCHAR(150) DEFAULT 'GEET 2.0',
    trainer_name VARCHAR(150) DEFAULT 'Prof. Ramesh Kumar',
    content_feedback JSON NOT NULL,
    trainer_feedback JSON NOT NULL,
    content_score INT DEFAULT 0,
    trainer_score INT DEFAULT 0,
    overall_rating DECIMAL(3,2) DEFAULT 5.00,
    comments TEXT NULL,
    signature_status VARCHAR(100) DEFAULT 'Pre-signed via KYC',
    trainer_status VARCHAR(50) DEFAULT 'pending',
    trainer_approved_by VARCHAR(100) NULL,
    trainer_approved_at DATETIME NULL,
    trainer_rejection_reason TEXT NULL,
    college_status VARCHAR(50) DEFAULT 'pending',
    college_approved_by VARCHAR(100) NULL,
    college_approved_at DATETIME NULL,
    college_rejection_reason TEXT NULL,
    overall_status VARCHAR(50) DEFAULT 'pending_trainer',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_feedback_student (student_id),
    INDEX idx_feedback_code (feedback_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Counselling Records
CREATE TABLE IF NOT EXISTS counselling_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    counselling_id VARCHAR(50) NOT NULL UNIQUE,
    student_id INT NULL,
    student_code VARCHAR(50) NULL,
    candidate_name VARCHAR(150) NOT NULL,
    profile_data JSON NOT NULL,
    training_readiness JSON NOT NULL,
    job_readiness JSON NOT NULL,
    summary_remarks TEXT NULL,
    counselor_recommendation VARCHAR(100) DEFAULT 'Recommended for Placement Training',
    signature_status VARCHAR(100) DEFAULT 'Pre-signed via KYC',
    trainer_status VARCHAR(50) DEFAULT 'pending',
    trainer_approved_by VARCHAR(100) NULL,
    trainer_approved_at DATETIME NULL,
    trainer_rejection_reason TEXT NULL,
    college_status VARCHAR(50) DEFAULT 'pending',
    college_approved_by VARCHAR(100) NULL,
    college_approved_at DATETIME NULL,
    college_rejection_reason TEXT NULL,
    overall_status VARCHAR(50) DEFAULT 'pending_trainer',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_counselling_student (student_id),
    INDEX idx_counselling_code (counselling_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

