<?php
// Onboarding Registration Processing Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$input = getJsonInput();
$token = trim($input['token'] ?? '');
$password = trim($input['password'] ?? '');

if (empty($token) || empty($password)) {
    sendResponse(false, 'Registration token and password are required.');
}

if (strlen($password) < 6) {
    sendResponse(false, 'Password must be at least 6 characters long.');
}

$db = Database::getConnection();

// Validate token
$tStmt = $db->prepare("SELECT r.*, u.role as creator_role FROM registration_tokens r JOIN users u ON r.creator_id = u.id WHERE r.token = ? AND r.is_used = 0 AND r.status = 'active' LIMIT 1");
$tStmt->execute([$token]);
$tokenData = $tStmt->fetch();

if (!$tokenData) {
    sendResponse(false, 'Invalid, expired or already used registration token.');
}

$targetRole = $tokenData['target_role'];
$creatorUserId = $tokenData['creator_id'];

try {
    $db->beginTransaction();
    
    $passwordHash = password_hash($password, PASSWORD_BCRYPT);
    
    if ($targetRole === 'staff') {
        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $department = trim($input['department'] ?? 'Placement Cell');
        $designation = trim($input['designation'] ?? 'Placement Coordinator');
        
        if (empty($fullName) || empty($email) || empty($mobile)) {
            throw new Exception("Full Name, Email and Mobile are required for Staff.");
        }
        
        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            throw new Exception("An account with email '$email' is already registered (Login ID: {$ex['unique_id']}). Please log in or use a different email address.");
        }
        
        $uniqueId = generateUniqueId('STF', 'staff', 'staff_id');
        
        $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, 'staff', ?, ?, 'active')");
        $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $email, $mobile]);
        $userId = $db->lastInsertId();
        
        $sStmt = $db->prepare("INSERT INTO staff (user_id, staff_id, full_name, email, mobile, department, designation, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $sStmt->execute([$userId, $uniqueId, $fullName, $email, $mobile, $department, $designation, $creatorUserId]);
        
        $createdMessage = "Staff account $uniqueId ($fullName) registered successfully.";
        logActivity($userId, 'staff', 'Staff Onboarded', $createdMessage);
        
    } else if ($targetRole === 'college') {
        $collegeName = trim($input['college_name'] ?? '');
        $collegeCode = trim($input['college_code'] ?? '');
        $email = trim($input['email'] ?? '');
        $contactNumber = trim($input['mobile'] ?? $input['contact_number'] ?? '');
        $city = trim($input['city'] ?? '');
        $state = trim($input['state'] ?? '');
        
        if (empty($collegeName) || empty($email)) {
            throw new Exception("College Name and Email Address are required.");
        }

        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            throw new Exception("An account with email '$email' is already registered (Login ID: {$ex['unique_id']}). Please log in or use a different email address.");
        }
        
        // Auto generate college code if not explicitly provided
        if (empty($collegeCode) && !empty($collegeName)) {
            $cleanName = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $collegeName));
            $prefix = substr($cleanName, 0, 6) ?: 'COL';
            $collegeCode = $prefix . '-' . rand(10, 99);
        }
        
        // Find staff_id from creator or parent_entity_id
        $staffId = null;
        if ($tokenData['creator_role'] === 'staff') {
            $stfQ = $db->prepare("SELECT id FROM staff WHERE user_id = ?");
            $stfQ->execute([$creatorUserId]);
            $staffId = $stfQ->fetchColumn();
        } else {
            $staffId = $tokenData['parent_entity_id'] ?: 1;
        }
        if (!$staffId) $staffId = 1;
        
        $uniqueId = generateUniqueId('COL', 'colleges', 'college_id');
        
        $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, 'college', ?, ?, 'active')");
        $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $email, $contactNumber]);
        $userId = $db->lastInsertId();
        
        $cStmt = $db->prepare("INSERT INTO colleges (user_id, college_id, staff_id, college_name, college_code, affiliation, university, address, city, state, pincode, contact_person, contact_number, email, website, establishment_year, principal_name, placement_officer, placement_officer_phone, placement_officer_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $cStmt->execute([
            $userId, $uniqueId, $staffId, $collegeName, $collegeCode,
            $input['affiliation'] ?? '', $input['university'] ?? '', $input['address'] ?? '',
            $city, $state, $input['pincode'] ?? '', $input['contact_person'] ?? '',
            $contactNumber, $email, $input['website'] ?? '', $input['establishment_year'] ?? NULL,
            $input['principal_name'] ?? '', $input['placement_officer'] ?? '',
            $input['placement_officer_phone'] ?? '', $input['placement_officer_email'] ?? ''
        ]);
        
        $createdMessage = "College $uniqueId ($collegeName) registered successfully.";
        logActivity($userId, 'college', 'College Onboarded', $createdMessage);
        
    } else if ($targetRole === 'trainer') {
        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $collegeId = $input['college_id'] ?? $tokenData['parent_entity_id'];
        
        if (empty($fullName) || empty($email) || empty($mobile)) {
            throw new Exception("Full Name, Email, and Mobile number are required.");
        }

        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            throw new Exception("An account with email '$email' is already registered (Login ID: {$ex['unique_id']}). Please log in or use a different email address.");
        }
        
        // Find staff_id from college or default
        if ($collegeId) {
            $cQ = $db->prepare("SELECT staff_id FROM colleges WHERE id = ?");
            $cQ->execute([$collegeId]);
            $staffId = $cQ->fetchColumn() ?: 1;
        } else {
            $collegeId = 1;
            $staffId = 1;
        }
        
        $uniqueId = generateUniqueId('TRN', 'trainers', 'trainer_id');
        
        $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, plain_password, role, email, phone, status) VALUES (?, ?, ?, ?, 'trainer', ?, ?, 'active')");
        $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $password, $email, $mobile]);
        $userId = $db->lastInsertId();
        
        $trStmt = $db->prepare("INSERT INTO trainers (user_id, trainer_id, college_id, staff_id, full_name, gender, dob, mobile, email, address, qualification, specialization, experience, joining_date, skills, plain_password) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $trStmt->execute([
            $userId, $uniqueId, $collegeId, $staffId, $fullName,
            $input['gender'] ?? '', $input['dob'] ?? NULL, $mobile, $email,
            $input['address'] ?? '', $input['qualification'] ?? '', $input['specialization'] ?? '',
            $input['experience'] ?? '', $input['joining_date'] ?? NULL, $input['skills'] ?? '',
            $password
        ]);
        
        $createdMessage = "Trainer $uniqueId ($fullName) registered successfully.";
        logActivity($userId, 'trainer', 'Trainer Onboarded', $createdMessage);
        
    } else if ($targetRole === 'student') {
        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $trainerId = $input['trainer_id'] ?? $tokenData['parent_entity_id'];
        
        if (empty($fullName) || empty($email) || empty($mobile)) {
            throw new Exception("Full Name, Email, and Mobile number are required.");
        }

        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            throw new Exception("An account with email '$email' is already registered (Login ID: {$ex['unique_id']}). Please log in or use a different email address.");
        }
        
        // Find college_id & staff_id from trainer or default
        if ($trainerId) {
            $tQ = $db->prepare("SELECT college_id, staff_id FROM trainers WHERE id = ?");
            $tQ->execute([$trainerId]);
            $tData = $tQ->fetch();
            $collegeId = $tData['college_id'] ?? 1;
            $staffId = $tData['staff_id'] ?? 1;
        } else {
            $trainerId = 1;
            $collegeId = 1;
            $staffId = 1;
        }
        
        $uniqueId = generateUniqueId('STU', 'students', 'student_id');
        
        $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, 'student', ?, ?, 'active')");
        $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $email, $mobile]);
        $userId = $db->lastInsertId();
        
        $aadharNumber = trim((string)($input['aadhar_number'] ?? $input['aadhaar_number'] ?? ''));
        $stStmt = $db->prepare("INSERT INTO students (user_id, student_id, trainer_id, college_id, staff_id, full_name, gender, dob, blood_group, aadhar_number, mobile, alt_mobile, email, address, city, state, pincode, department, course, degree, specialization, register_number, admission_number, academic_year, year_of_study, semester, cgpa, percentage, sslc_percentage, hsc_percentage, backlogs, technical_skills, soft_skills, languages, tools, certifications, projects, internships, preferred_job_role, preferred_location, expected_salary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stStmt->execute([
            $userId, $uniqueId, $trainerId, $collegeId, $staffId,
            $fullName, $input['gender'] ?? '', $input['dob'] ?? NULL, $input['blood_group'] ?? '',
            $aadharNumber,
            $mobile, $input['alt_mobile'] ?? '', $email, $input['address'] ?? '',
            $input['city'] ?? '', $input['state'] ?? '', $input['pincode'] ?? '',
            $input['department'] ?? '', $input['course'] ?? '', $input['degree'] ?? '', $input['specialization'] ?? '',
            $input['register_number'] ?? '', $input['admission_number'] ?? '', $input['academic_year'] ?? '',
            $input['year_of_study'] ?? '', $input['semester'] ?? '', $input['cgpa'] ?? 0.00,
            $input['percentage'] ?? 0.00, $input['sslc_percentage'] ?? 0.00, $input['hsc_percentage'] ?? 0.00,
            $input['backlogs'] ?? 0, $input['technical_skills'] ?? '', $input['soft_skills'] ?? '',
            $input['languages'] ?? '', $input['tools'] ?? '', $input['certifications'] ?? '',
            $input['projects'] ?? '', $input['internships'] ?? '', $input['preferred_job_role'] ?? '',
            $input['preferred_location'] ?? '', $input['expected_salary'] ?? ''
        ]);
        
        $createdMessage = "Student $uniqueId ($fullName) registered successfully.";
        logActivity($userId, 'student', 'Student Onboarded', $createdMessage);
    }
    
    // Mark token as used
    $db->prepare("UPDATE registration_tokens SET is_used = 1, status = 'used' WHERE id = ?")->execute([$tokenData['id']]);
    
    $db->commit();
    
    sendResponse(true, "Registration completed successfully! Your unique Login ID is: " . $uniqueId, [
        'unique_id' => $uniqueId,
        'role' => $targetRole
    ]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    if ($e->getCode() == 23000 || strpos($e->getMessage(), '1062') !== false) {
        sendResponse(false, "An account with email '$email' or mobile number already exists in the system. Please log in using your existing account.");
    } else {
        sendResponse(false, 'Registration failed: ' . $e->getMessage());
    }
} catch (Exception $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    sendResponse(false, 'Registration failed: ' . $e->getMessage());
}
