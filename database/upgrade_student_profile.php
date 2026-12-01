<?php
// Upgrade script to add complete student profile & bank fields to students table
require_once __DIR__ . '/../api/config/database.php';

try {
    $db = Database::getConnection();
    
    $studentCols = [
        "aadhar_number VARCHAR(50) NULL",
        "first_name VARCHAR(100) NULL",
        "last_name VARCHAR(100) NULL",
        "age INT DEFAULT 20",
        "category VARCHAR(50) DEFAULT 'GC'", // GC, BC, SC, OT, ST
        "pwd_status VARCHAR(20) DEFAULT 'No'", // Person with disability
        "country VARCHAR(100) DEFAULT 'India'",
        "district VARCHAR(100) NULL",
        "zip_code VARCHAR(20) NULL",
        "university VARCHAR(150) NULL",
        "programme_duration VARCHAR(50) DEFAULT '4 Years'",
        "passing_year VARCHAR(20) DEFAULT '2026'",
        // Family Details
        "father_name VARCHAR(150) NULL",
        "father_phone VARCHAR(20) NULL",
        "annual_income VARCHAR(50) NULL",
        "mother_name VARCHAR(150) NULL",
        "family_employment VARCHAR(100) NULL",
        "employee_check VARCHAR(50) NULL",
        // Training Information
        "training_location VARCHAR(150) NULL",
        "course_id VARCHAR(50) NULL",
        "batch_id VARCHAR(50) NULL",
        "training_status VARCHAR(50) DEFAULT 'Under Training'",
        "center_name VARCHAR(150) NULL",
        // Bank Details
        "bank_name VARCHAR(150) NULL",
        "branch_name VARCHAR(150) NULL",
        "account_number VARCHAR(50) NULL",
        "ifsc_code VARCHAR(50) NULL",
        "account_holder_name VARCHAR(150) NULL",
        // KYC documents paths
        "aadhar_front_path VARCHAR(255) NULL",
        "aadhar_back_path VARCHAR(255) NULL",
        "pan_number VARCHAR(50) NULL",
        "pan_card_path VARCHAR(255) NULL",
        "photo_path VARCHAR(255) NULL",
        "sslc_cert_path VARCHAR(255) NULL",
        "hsc_cert_path VARCHAR(255) NULL",
        "semester_cert_path VARCHAR(255) NULL",
        "experience_cert_path VARCHAR(255) NULL",
        "graduation_cert_path VARCHAR(255) NULL",
        "signature_path VARCHAR(255) NULL"
    ];

    foreach ($studentCols as $colDef) {
        $colName = explode(' ', $colDef)[0];
        $check = $db->query("SHOW COLUMNS FROM students LIKE '$colName'")->fetch();
        if (!$check) {
            $db->exec("ALTER TABLE students ADD COLUMN $colDef");
            echo "Added $colName to students table\n";
        }
    }
    
    // Update sample student record (STU-00001) with full profile values
    $db->exec("UPDATE students SET 
        aadhar_number = '7894 5612 3014',
        first_name = 'David',
        last_name = 'Miller',
        age = 22,
        category = 'BC',
        pwd_status = 'No',
        country = 'India',
        district = 'Coimbatore',
        zip_code = '641006',
        university = 'Anna University',
        programme_duration = '4 Years',
        passing_year = '2026',
        father_name = 'Marimuthu',
        father_phone = '9876543210',
        annual_income = '₹1,50,000',
        mother_name = 'Meenakshi',
        family_employment = 'Unemployed',
        employee_check = 'No',
        training_location = 'Saravanampatti',
        course_id = 'CRS-101',
        batch_id = 'BATCH-2026-A',
        training_status = 'Active Training',
        center_name = 'Ivilam Academy',
        bank_name = 'State Bank of India',
        branch_name = 'Ooty Main Branch',
        account_number = '38901234567',
        ifsc_code = 'SBIN0000890',
        account_holder_name = 'David Miller'
        WHERE student_id = 'STU-00001'");

    echo "Student profile table migration completed successfully!\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
