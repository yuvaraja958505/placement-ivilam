<?php
// API for Excel Import of Students
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff']);
$db = Database::getConnection();

// Ensure all schema columns exist
$cols = [
    'first_name' => 'VARCHAR(100) NULL',
    'last_name' => 'VARCHAR(100) NULL',
    'aadhar_number' => 'VARCHAR(50) NULL',
    'pan_number' => 'VARCHAR(50) NULL',
    'age' => 'INT NULL',
    'category' => 'VARCHAR(50) NULL',
    'pwd_status' => 'VARCHAR(20) NULL',
    'country' => 'VARCHAR(100) NULL',
    'district' => 'VARCHAR(100) NULL',
    'zip_code' => 'VARCHAR(20) NULL',
    'university' => 'VARCHAR(150) NULL',
    'programme_duration' => 'VARCHAR(50) NULL',
    'passing_year' => 'VARCHAR(50) NULL',
    'father_name' => 'VARCHAR(150) NULL',
    'father_phone' => 'VARCHAR(50) NULL',
    'annual_income' => 'VARCHAR(50) NULL',
    'mother_name' => 'VARCHAR(150) NULL',
    'family_employment' => 'VARCHAR(100) NULL',
    'employee_check' => 'VARCHAR(50) NULL',
    'experience' => 'VARCHAR(50) NULL',
    'training_location' => 'VARCHAR(150) NULL',
    'course_id' => 'VARCHAR(50) NULL',
    'batch_id' => 'VARCHAR(50) NULL',
    'training_status' => 'VARCHAR(50) NULL',
    'center_name' => 'VARCHAR(150) NULL',
    'operator_role' => 'VARCHAR(150) NULL',
    'bank_name' => 'VARCHAR(150) NULL',
    'branch_name' => 'VARCHAR(150) NULL',
    'account_number' => 'VARCHAR(100) NULL',
    'ifsc_code' => 'VARCHAR(50) NULL',
    'account_holder_name' => 'VARCHAR(150) NULL',
    'plain_password' => 'VARCHAR(100) NULL DEFAULT "student123"'
];
foreach ($cols as $col => $def) {
    try { $db->exec("ALTER TABLE students ADD COLUMN `$col` $def"); } catch (Exception $e) {}
}
try { $db->exec("ALTER TABLE users ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'student123'"); } catch (Exception $e) {}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = getJsonInput();
    $rows = $input['records'] ?? [];
    $defaultTrainerId = $input['default_trainer_id'] ?? null;
    $defaultCollegeId = $input['default_college_id'] ?? null;
    $skipDuplicates = $input['skip_duplicates'] ?? true;

    if (empty($rows) || !is_array($rows)) {
        sendResponse(false, 'No student records provided for import.');
    }

    // Lookup caches
    $colleges = $db->query("SELECT id, college_id, college_name, staff_id FROM colleges")->fetchAll();
    $trainers = $db->query("SELECT id, trainer_id, full_name, college_id, staff_id FROM trainers")->fetchAll();
    $staffList = $db->query("SELECT id, staff_id, full_name FROM staff")->fetchAll();

    $collegeMap = [];
    foreach ($colleges as $c) {
        $collegeMap[strtolower($c['college_id'])] = $c;
        $collegeMap[strtolower($c['college_name'])] = $c;
        $collegeMap[$c['id']] = $c;
    }

    $trainerMap = [];
    foreach ($trainers as $t) {
        $trainerMap[strtolower($t['trainer_id'])] = $t;
        $trainerMap[strtolower($t['full_name'])] = $t;
        $trainerMap[$t['id']] = $t;
    }

    $staffMap = [];
    foreach ($staffList as $st) {
        $staffMap[strtolower($st['staff_id'])] = $st;
        $staffMap[strtolower($st['full_name'])] = $st;
        $staffMap[$st['id']] = $st;
    }

    // Default fallbacks
    $firstTrainer = reset($trainers);
    $firstCollege = reset($colleges);
    $firstStaff = reset($staffList);

    $fallbackTrainerId = $defaultTrainerId ?: ($firstTrainer['id'] ?? 1);
    $fallbackCollegeId = $defaultCollegeId ?: ($firstCollege['id'] ?? 1);
    $fallbackStaffId = $firstStaff['id'] ?? 1;

    $successCount = 0;
    $skippedCount = 0;
    $failedCount = 0;
    $results = [];

    foreach ($rows as $index => $row) {
        $rowNum = $index + 1;
        $fullName = trim($row['full_name'] ?? '');
        if (empty($fullName)) {
            $fullName = trim(($row['first_name'] ?? '') . ' ' . ($row['last_name'] ?? ''));
        }
        $email = strtolower(trim($row['email'] ?? ''));
        $mobile = trim((string)($row['mobile'] ?? $row['phone'] ?? $row['mobile_number'] ?? $row['contact_number'] ?? ''));
        $altMobile = trim((string)($row['alt_mobile'] ?? $row['alternate_mobile'] ?? $row['alt_phone'] ?? $row['alternate_phone'] ?? $row['secondary_mobile'] ?? ''));
        $address = trim((string)($row['address'] ?? $row['full_address'] ?? $row['permanent_address'] ?? ''));
        $aadharNumber = trim((string)($row['aadhar_number'] ?? $row['aadhaar_number'] ?? $row['aadhaar_card_number'] ?? $row['aadhar_card_number'] ?? $row['aadhaar'] ?? $row['aadhar'] ?? ''));

        // If primary mobile is empty but alternate mobile is provided, use alternate mobile as primary
        if (empty($mobile) && !empty($altMobile)) {
            $mobile = $altMobile;
            $altMobile = '';
        }

        $password = trim((string)($row['password'] ?? 'student123'));
        if (empty($password)) $password = 'student123';

        // Validation
        if (empty($fullName) || empty($email) || empty($mobile)) {
            $failedCount++;
            $results[] = [
                'row' => $rowNum,
                'full_name' => $fullName ?: 'N/A',
                'email' => $email ?: 'N/A',
                'status' => 'failed',
                'message' => 'Missing required fields (Full Name, Email, or Mobile)'
            ];
            continue;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $failedCount++;
            $results[] = [
                'row' => $rowNum,
                'full_name' => $fullName,
                'email' => $email,
                'status' => 'failed',
                'message' => "Invalid email format: '$email'"
            ];
            continue;
        }

        // Check DB duplicate email
        $chkStmt = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkStmt->execute([$email]);
        if ($existing = $chkStmt->fetch()) {
            if ($skipDuplicates) {
                $skippedCount++;
                $results[] = [
                    'row' => $rowNum,
                    'full_name' => $fullName,
                    'email' => $email,
                    'status' => 'skipped',
                    'message' => "Email already registered in system (Login ID: {$existing['unique_id']})"
                ];
                continue;
            }
        }

        // Resolve Trainer
        $tRef = trim($row['trainer_id'] ?? $row['trainer_code'] ?? $row['trainer_name'] ?? '');
        $trainerObj = null;
        if (!empty($tRef)) {
            $trainerObj = $trainerMap[strtolower($tRef)] ?? null;
        }
        if (!$trainerObj && $defaultTrainerId && isset($trainerMap[$defaultTrainerId])) {
            $trainerObj = $trainerMap[$defaultTrainerId];
        }

        $trainerId = $trainerObj ? $trainerObj['id'] : $fallbackTrainerId;
        $collegeId = $trainerObj ? $trainerObj['college_id'] : $fallbackCollegeId;
        $staffId = $trainerObj ? $trainerObj['staff_id'] : $fallbackStaffId;

        // Override College if specifically supplied
        $cRef = trim($row['college_id'] ?? $row['college_code'] ?? $row['college_name'] ?? '');
        if (!empty($cRef) && isset($collegeMap[strtolower($cRef)])) {
            $cObj = $collegeMap[strtolower($cRef)];
            $collegeId = $cObj['id'];
            if (!empty($cObj['staff_id'])) $staffId = $cObj['staff_id'];
        }

        $uniqueId = generateUniqueId('STU', 'students', 'student_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        try {
            $db->beginTransaction();

            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, plain_password, role, email, phone, status) VALUES (?, ?, ?, ?, 'student', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $password, $email, $mobile]);
            $userId = $db->lastInsertId();

            $stStmt = $db->prepare("INSERT INTO students (
                user_id, student_id, trainer_id, college_id, staff_id, full_name, first_name, last_name,
                gender, dob, blood_group, aadhar_number, mobile, alt_mobile, email, address, city, state, pincode,
                department, course, degree, specialization, register_number, admission_number, academic_year,
                year_of_study, semester, cgpa, percentage, sslc_percentage, hsc_percentage, diploma_percentage, backlogs,
                technical_skills, soft_skills, languages, tools, certifications, projects, internships,
                preferred_job_role, preferred_location, expected_salary, plain_password, status
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, 'active'
            )");

            $stStmt->execute([
                $userId,
                $uniqueId,
                $trainerId,
                $collegeId,
                $staffId,
                $fullName,
                $row['first_name'] ?? '',
                $row['last_name'] ?? '',
                $row['gender'] ?? 'Male',
                !empty($row['dob']) ? $row['dob'] : NULL,
                $row['blood_group'] ?? '',
                $aadharNumber,
                $mobile,
                $altMobile,
                $email,
                $address,
                $row['city'] ?? '',
                $row['state'] ?? '',
                $row['pincode'] ?? '',
                $row['department'] ?? '',
                $row['course'] ?? '',
                $row['degree'] ?? '',
                $row['specialization'] ?? '',
                $row['register_number'] ?? '',
                $row['admission_number'] ?? '',
                $row['academic_year'] ?? '',
                $row['year_of_study'] ?? '',
                $row['semester'] ?? '',
                floatval($row['cgpa'] ?? 0),
                floatval($row['percentage'] ?? 0),
                floatval($row['sslc_percentage'] ?? 0),
                floatval($row['hsc_percentage'] ?? 0),
                floatval($row['diploma_percentage'] ?? 0),
                intval($row['backlogs'] ?? 0),
                $row['technical_skills'] ?? '',
                $row['soft_skills'] ?? '',
                $row['languages'] ?? '',
                $row['tools'] ?? '',
                $row['certifications'] ?? '',
                $row['projects'] ?? '',
                $row['internships'] ?? '',
                $row['preferred_job_role'] ?? '',
                $row['preferred_location'] ?? '',
                $row['expected_salary'] ?? '',
                $password
            ]);

            $db->commit();
            $successCount++;
            $results[] = [
                'row' => $rowNum,
                'full_name' => $fullName,
                'email' => $email,
                'student_id' => $uniqueId,
                'status' => 'success',
                'message' => "Registered as $uniqueId"
            ];
        } catch (Exception $e) {
            $db->rollBack();
            $failedCount++;
            $results[] = [
                'row' => $rowNum,
                'full_name' => $fullName,
                'email' => $email,
                'status' => 'failed',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }

    logActivity($authUser['user_id'], $authUser['role'], 'Bulk Excel Student Import', "Imported $successCount students ($skippedCount skipped, $failedCount failed).");

    sendResponse(true, "Student Excel import processed: $successCount imported, $skippedCount skipped, $failedCount failed", [
        'imported_count' => $successCount,
        'skipped_count' => $skippedCount,
        'failed_count' => $failedCount,
        'total_processed' => count($rows),
        'results' => $results
    ]);
}
