<?php
// Script to alter placement_drives and careers table to include new job posting fields
require_once __DIR__ . '/../api/config/database.php';

try {
    $db = Database::getConnection();
    
    // Add columns to placement_drives if they don't exist
    $columns = [
        "category VARCHAR(100) DEFAULT 'IT'",
        "designation VARCHAR(150) NULL",
        "job_type VARCHAR(50) DEFAULT 'Full Time'",
        "interview_mode VARCHAR(50) DEFAULT 'Online'",
        "qualification VARCHAR(150) DEFAULT 'Any'",
        "min_experience INT DEFAULT 0",
        "max_experience INT DEFAULT 0",
        "min_salary VARCHAR(50) DEFAULT '300000'",
        "max_salary VARCHAR(50) DEFAULT '600000'",
        "working_hours VARCHAR(100) DEFAULT '9 AM - 6 PM'",
        "apply_code VARCHAR(100) NULL",
        "apply_link VARCHAR(255) NULL",
        "apply_guide TEXT NULL"
    ];
    
    foreach ($columns as $colDef) {
        $colName = explode(' ', $colDef)[0];
        $check = $db->query("SHOW COLUMNS FROM placement_drives LIKE '$colName'")->fetch();
        if (!$check) {
            $db->exec("ALTER TABLE placement_drives ADD COLUMN $colDef");
            echo "Added column $colName to placement_drives\n";
        }
    }
    
    // Add columns to careers as well
    $careerCols = [
        "category VARCHAR(100) DEFAULT 'IT'",
        "designation VARCHAR(150) NULL",
        "apply_code VARCHAR(100) NULL",
        "apply_link VARCHAR(255) NULL",
        "apply_guide TEXT NULL"
    ];
    
    foreach ($careerCols as $colDef) {
        $colName = explode(' ', $colDef)[0];
        $check = $db->query("SHOW COLUMNS FROM careers LIKE '$colName'")->fetch();
        if (!$check) {
            $db->exec("ALTER TABLE careers ADD COLUMN $colDef");
            echo "Added column $colName to careers\n";
        }
    }
    
    // Update existing sample placement drive with sample values
    $db->exec("UPDATE placement_drives SET 
        category = 'IT', 
        designation = 'Senior Developer', 
        job_type = 'Full Time', 
        interview_mode = 'Online', 
        qualification = 'B.E / B.Tech / MCA', 
        min_experience = 0, 
        max_experience = 2, 
        min_salary = '300000', 
        max_salary = '600000', 
        working_hours = '9 AM - 6 PM', 
        apply_code = 'JOB-APPLY-2026-X1', 
        apply_link = 'https://careers.globaltech.com/apply/x1', 
        apply_guide = 'Submit application with student ID and resume. Online coding test link will be emailed.'");

    echo "Database alter and sample update completed successfully!\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
