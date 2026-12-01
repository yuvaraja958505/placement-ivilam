<?php
// Database setup & initial seed script
header('Content-Type: text/plain');

$host = 'localhost';
$user = 'root';
$pass = '';

try {
    // 1. Connect without DB name to create DB
    $pdo = new PDO("mysql:host=$host", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]);
    
    $sqlFile = __DIR__ . '/../../database/schema.sql';
    if (!file_exists($sqlFile)) {
        die("Schema file not found at: " . $sqlFile);
    }
    
    $sql = file_get_contents($sqlFile);
    $pdo->exec($sql);
    echo "Database created and schema applied successfully!\n";
    
    // Connect to placement_ivilam DB
    $pdo = new PDO("mysql:host=$host;dbname=placement_ivilam;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
    
    // 2. Seed Admin User
    $adminPassword = password_hash('admin123', PASSWORD_BCRYPT);
    $stmt = $pdo->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute(['ADM-00001', 'admin', $adminPassword, 'admin', 'admin@placement.edu', '+19876543210', 'active']);
    $adminUserId = $pdo->lastInsertId();
    echo "Admin user created (Username: admin, Password: admin123)\n";
    
    // 3. Seed Staff
    $staff1Pass = password_hash('staff123', PASSWORD_BCRYPT);
    $stmt->execute(['STF-00001', 'staff1', $staff1Pass, 'staff', 'alex.morgan@placement.edu', '+19876543211', 'active']);
    $staff1UserId = $pdo->lastInsertId();
    
    $stmtStaff = $pdo->prepare("INSERT INTO staff (user_id, staff_id, full_name, email, mobile, department, designation, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtStaff->execute([$staff1UserId, 'STF-00001', 'Alex Morgan', 'alex.morgan@placement.edu', '+19876543211', 'Placement Cell', 'Senior Placement Director', 'active', $adminUserId]);
    $staff1Id = $pdo->lastInsertId();
    
    $staff2Pass = password_hash('staff123', PASSWORD_BCRYPT);
    $stmt->execute(['STF-00002', 'staff2', $staff2Pass, 'staff', 'sarah.jenkins@placement.edu', '+19876543212', 'active']);
    $staff2UserId = $pdo->lastInsertId();
    $stmtStaff->execute([$staff2UserId, 'STF-00002', 'Sarah Jenkins', 'sarah.jenkins@placement.edu', '+19876543212', 'Sub-Admin Operations', 'Placement Officer', 'active', $adminUserId]);
    $staff2Id = $pdo->lastInsertId();
    
    echo "Staff accounts created (STF-00001, STF-00002)\n";
    
    // 4. Seed Colleges under Staff
    $col1Pass = password_hash('college123', PASSWORD_BCRYPT);
    $stmt->execute(['COL-00001', 'college1', $col1Pass, 'college', 'contact@apextech.edu', '+1800112233', 'active']);
    $col1UserId = $pdo->lastInsertId();
    
    $stmtCol = $pdo->prepare("INSERT INTO colleges (user_id, college_id, staff_id, college_name, college_code, affiliation, university, address, city, state, pincode, contact_person, contact_number, email, website, establishment_year, principal_name, placement_officer, placement_officer_phone, placement_officer_email, kyc_status, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtCol->execute([$col1UserId, 'COL-00001', $staff1Id, 'Apex Institute of Technology', 'APEX-01', 'AICTE Approved', 'Anna University', '120 Knowledge Park', 'Chennai', 'Tamil Nadu', '600028', 'Dr. V. Raman', '+1800112233', 'contact@apextech.edu', 'https://apextech.edu', 2005, 'Dr. M. Sundaram', 'Prof. K. Venkatesh', '+19876543301', 'placement@apextech.edu', 'verified', 'active']);
    $col1Id = $pdo->lastInsertId();
    
    $col2Pass = password_hash('college123', PASSWORD_BCRYPT);
    $stmt->execute(['COL-00002', 'college2', $col2Pass, 'college', 'info@horizoneng.edu', '+1800112244', 'active']);
    $col2UserId = $pdo->lastInsertId();
    $stmtCol->execute([$col2UserId, 'COL-00002', $staff1Id, 'Horizon College of Engineering', 'HORIZON-02', 'UGC Autonomous', 'VTU University', '45 Innovation Drive', 'Bangalore', 'Karnataka', '560001', 'Mrs. Priya Nair', '+1800112244', 'info@horizoneng.edu', 'https://horizoneng.edu', 2010, 'Dr. S. Kulkarni', 'Prof. Arvind Swamy', '+19876543302', 'placement@horizoneng.edu', 'verified', 'active']);
    $col2Id = $pdo->lastInsertId();
    
    $col3Pass = password_hash('college123', PASSWORD_BCRYPT);
    $stmt->execute(['COL-00003', 'college3', $col3Pass, 'college', 'admin@globaltech.edu', '+1800112255', 'active']);
    $col3UserId = $pdo->lastInsertId();
    $stmtCol->execute([$col3UserId, 'COL-00003', $staff2Id, 'Global Tech University', 'GLOBAL-03', 'AICTE Approved', 'JNTU University', '88 Tech Zone', 'Hyderabad', 'Telangana', '500081', 'Mr. Ramesh Babu', '+1800112255', 'admin@globaltech.edu', 'https://globaltech.edu', 2012, 'Dr. G. Reddy', 'Prof. S. Rao', '+19876543303', 'placements@globaltech.edu', 'pending', 'active']);
    $col3Id = $pdo->lastInsertId();
    
    echo "Colleges created (COL-00001, COL-00002, COL-00003)\n";
    
    // 5. Seed Trainers under Colleges
    $trn1Pass = password_hash('trainer123', PASSWORD_BCRYPT);
    $stmt->execute(['TRN-00001', 'trainer1', $trn1Pass, 'trainer', 'robert.lang@placement.edu', '+1987654401', 'active']);
    $trn1UserId = $pdo->lastInsertId();
    
    $stmtTrn = $pdo->prepare("INSERT INTO trainers (user_id, trainer_id, college_id, staff_id, full_name, gender, dob, mobile, email, address, qualification, specialization, experience, joining_date, skills, kyc_status, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtTrn->execute([$trn1UserId, 'TRN-00001', $col1Id, $staff1Id, 'Dr. Robert Lang', 'Male', '1985-04-12', '+1987654401', 'robert.lang@placement.edu', 'Tech City Phase 1', 'Ph.D in Computer Science', 'Full Stack Web Development & Cloud', '10 Years', '2020-01-15', 'React, PHP, MySQL, Node.js, AWS', 'verified', 'active']);
    $trn1Id = $pdo->lastInsertId();
    
    $trn2Pass = password_hash('trainer123', PASSWORD_BCRYPT);
    $stmt->execute(['TRN-00002', 'trainer2', $trn2Pass, 'trainer', 'anita.roy@placement.edu', '+1987654402', 'active']);
    $trn2UserId = $pdo->lastInsertId();
    $stmtTrn->execute([$trn2UserId, 'TRN-00002', $col1Id, $staff1Id, 'Anita Roy', 'Female', '1989-08-22', '+1987654402', 'anita.roy@placement.edu', 'Green Park Avenue', 'M.Tech AI & Data Science', 'Machine Learning & Python Analytics', '7 Years', '2021-06-01', 'Python, PyTorch, SQL, Scikit-learn', 'verified', 'active']);
    $trn2Id = $pdo->lastInsertId();
    
    $trn3Pass = password_hash('trainer123', PASSWORD_BCRYPT);
    $stmt->execute(['TRN-00003', 'trainer3', $trn3Pass, 'trainer', 'vikram.seth@placement.edu', '+1987654403', 'active']);
    $trn3UserId = $pdo->lastInsertId();
    $stmtTrn->execute([$trn3UserId, 'TRN-00003', $col2Id, $staff1Id, 'Vikram Seth', 'Male', '1988-11-05', '+1987654403', 'vikram.seth@placement.edu', 'MG Road Layout', 'M.Tech Software Systems', 'Java Enterprise & Microservices', '8 Years', '2021-03-10', 'Java, Spring Boot, MySQL, Docker', 'pending', 'active']);
    $trn3Id = $pdo->lastInsertId();
    
    echo "Trainers created (TRN-00001, TRN-00002, TRN-00003)\n";
    
    // 6. Seed Students under Trainers
    $stmtStuUser = $pdo->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmtStu = $pdo->prepare("INSERT INTO students (user_id, student_id, trainer_id, college_id, staff_id, full_name, gender, dob, blood_group, mobile, alt_mobile, email, address, city, state, pincode, department, course, degree, specialization, register_number, admission_number, academic_year, year_of_study, semester, cgpa, percentage, sslc_percentage, hsc_percentage, backlogs, technical_skills, soft_skills, languages, tools, certifications, projects, internships, placement_status, preferred_job_role, preferred_location, expected_salary, placed_company, placed_package, placed_date, kyc_status, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    
    $stuPass = password_hash('student123', PASSWORD_BCRYPT);
    
    // Student 1 (Placed)
    $stmtStuUser->execute(['STU-00001', 'STU-00001', $stuPass, 'student', 'david.miller@student.edu', '+1987655001', 'active']);
    $s1UserId = $pdo->lastInsertId();
    $stmtStu->execute([$s1UserId, 'STU-00001', $trn1Id, $col1Id, $staff1Id, 'David Miller', 'Male', '2002-05-14', 'O+', '+1987655001', '+1987655099', 'david.miller@student.edu', '12 Beach Road', 'Chennai', 'Tamil Nadu', '600001', 'Computer Science & Engineering', 'B.E Computer Science', 'Bachelor of Engineering', 'Web Development', 'REG2022CS01', 'ADM2022001', '2022-2026', 'Final Year', '8th Semester', 9.15, 91.50, 95.00, 92.50, 0, 'React, PHP, MySQL, JavaScript, HTML, CSS', 'Communication, Leadership, Problem Solving', 'English, Tamil', 'Git, VS Code, Postman', 'AWS Certified Developer, Oracle SQL Specialist', 'Student Placement Management Portal, E-Commerce Platform', '3 Months Web Dev Internship at TechSol', 'placed', 'Full Stack Developer', 'Chennai / Bangalore', '$12,000 / annum', 'Google Inc', '$14,000', '2026-02-15', 'verified', 'active']);
    
    // Student 2 (Eligible)
    $stmtStuUser->execute(['STU-00002', 'STU-00002', $stuPass, 'student', 'emily.watson@student.edu', '+1987655002', 'active']);
    $s2UserId = $pdo->lastInsertId();
    $stmtStu->execute([$s2UserId, 'STU-00002', $trn1Id, $col1Id, $staff1Id, 'Emily Watson', 'Female', '2003-01-20', 'A+', '+1987655002', '+1987655098', 'emily.watson@student.edu', '88 Palm Grove', 'Chennai', 'Tamil Nadu', '600004', 'Information Technology', 'B.Tech IT', 'Bachelor of Technology', 'Frontend UI/UX', 'REG2022IT05', 'ADM2022045', '2022-2026', 'Final Year', '8th Semester', 8.75, 87.50, 92.00, 89.00, 0, 'React, Tailwind CSS, JavaScript, Figma', 'Teamwork, Creativity', 'English, Hindi', 'Figma, GitHub, Webpack', 'Meta Front-End Developer Certificate', 'Interactive Dashboard System', '2 Months UI Design Intern', 'eligible', 'Frontend Engineer', 'Bangalore', '$9,000 / annum', NULL, NULL, NULL, 'verified', 'active']);

    echo "Students created (STU-00001 to STU-00002)\n";
    
    // 7. Seed Careers
    $stmtCar = $pdo->prepare("INSERT INTO careers (career_id, title, category, designation, description, required_skills, eligibility, min_salary, max_salary, apply_code, apply_guide, job_roles, recommended_courses, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtCar->execute(['CAR-00001', 'Full Stack Web Developer', 'IT', 'Senior Full Stack Engineer', 'Build modern web applications with frontend React and backend PHP/Node.js.', 'React, PHP, Node.js, MySQL, REST APIs, HTML5, CSS3, JavaScript', 'Degree in BE/B.Tech/BCA/MCA with CGPA > 6.5', '₹4,00000', '₹8,00000', 'CAR-CODE-2026-F1', 'Apply using your Student ID and complete the technical evaluation test.', 'Frontend Developer, Backend Engineer, Full Stack Architect', 'React Mastery, PHP REST API Masterclass, MySQL Database Optimization', 'active']);
    
    echo "Careers created\n";
    
    // 8. Seed Placement Drives
    $stmtDrv = $pdo->prepare("INSERT INTO placement_drives (drive_id, company_name, job_role, category, designation, job_location, job_type, interview_mode, qualification, min_experience, max_experience, min_salary, max_salary, working_hours, salary_ctc, application_deadline, status, job_description, apply_code, apply_link, apply_guide, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmtDrv->execute(['PLC-00001', 'Global Tech Solutions', 'Senior PHP Developer', 'IT', 'Lead Software Engineer', 'Chennai & Bangalore', 'Full Time', 'Online', 'B.E / B.Tech / MCA', 0, 2, '300000', '600000', '9 AM – 6 PM', '₹3,00000 - ₹6,00000/yr', '2026-04-10', 'applications_open', 'Recruiting enthusiastic software engineers for core product development using PHP REST API and React.', 'JOB-APPLY-2026-X1', 'https://careers.globaltech.com/apply/x1', 'Submit application with student ID and resume. Online coding test link will be emailed.', $adminUserId]);

    echo "Placement Drives created\n";
    
    echo "\n=== ALL SETUP COMPLETED SUCCESSFULLY! ===\n";
    
} catch (Exception $e) {
    die("Database setup failed: " . $e->getMessage() . "\n");
}
