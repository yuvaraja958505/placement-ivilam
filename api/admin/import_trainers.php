<?php
// API for Excel Import of Trainers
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
    'state' => 'VARCHAR(100) NULL',
    'district' => 'VARCHAR(100) NULL',
    'city' => 'VARCHAR(100) NULL',
    'zip_code' => 'VARCHAR(20) NULL',
    'university' => 'VARCHAR(150) NULL',
    'department' => 'VARCHAR(100) NULL',
    'course' => 'VARCHAR(100) NULL',
    'programme_duration' => 'VARCHAR(50) NULL',
    'passing_year' => 'VARCHAR(50) NULL',
    'father_name' => 'VARCHAR(150) NULL',
    'father_phone' => 'VARCHAR(50) NULL',
    'annual_income' => 'VARCHAR(50) NULL',
    'mother_name' => 'VARCHAR(150) NULL',
    'family_employment' => 'VARCHAR(100) NULL',
    'employee_check' => 'VARCHAR(50) NULL',
    'operator_role' => 'VARCHAR(150) NULL',
    'training_location' => 'VARCHAR(150) NULL',
    'course_id' => 'VARCHAR(50) NULL',
    'batch_id' => 'VARCHAR(50) NULL',
    'training_status' => 'VARCHAR(50) NULL',
    'center_name' => 'VARCHAR(150) NULL',
    'bank_name' => 'VARCHAR(150) NULL',
    'branch_name' => 'VARCHAR(150) NULL',
    'account_number' => 'VARCHAR(100) NULL',
    'ifsc_code' => 'VARCHAR(50) NULL',
    'account_holder_name' => 'VARCHAR(150) NULL',
    'plain_password' => 'VARCHAR(100) NULL DEFAULT "trainer123"'
];
foreach ($cols as $col => $def) {
    try { $db->exec("ALTER TABLE trainers ADD COLUMN `$col` $def"); } catch (Exception $e) {}
}
try { $db->exec("ALTER TABLE users ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'trainer123'"); } catch (Exception $e) {}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = getJsonInput();
    $rows = $input['records'] ?? [];
    $defaultCollegeId = $input['default_college_id'] ?? null;
    $skipDuplicates = $input['skip_duplicates'] ?? true;

    if (empty($rows) || !is_array($rows)) {
        sendResponse(false, 'No trainer records provided for import.');
    }

    // Lookup caches
    $colleges = $db->query("SELECT id, college_id, college_name, staff_id FROM colleges")->fetchAll();
    $staffList = $db->query("SELECT id, staff_id, full_name FROM staff")->fetchAll();

    $collegeMap = [];
    foreach ($colleges as $c) {
        $collegeMap[strtolower($c['college_id'])] = $c;
        $collegeMap[strtolower($c['college_name'])] = $c;
        $collegeMap[$c['id']] = $c;
    }

    $staffMap = [];
    foreach ($staffList as $st) {
        $staffMap[strtolower($st['staff_id'])] = $st;
        $staffMap[strtolower($st['full_name'])] = $st;
        $staffMap[$st['id']] = $st;
    }

    // Default fallbacks
    $firstCollege = reset($colleges);
    $firstStaff = reset($staffList);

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
        $mobile = trim((string)($row['mobile'] ?? ''));
        $password = trim((string)($row['password'] ?? 'trainer123'));
        if (empty($password)) $password = 'trainer123';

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

        // Resolve College
        $cRef = trim($row['college_id'] ?? $row['college_code'] ?? $row['college_name'] ?? '');
        $cObj = null;
        if (!empty($cRef)) {
            $cObj = $collegeMap[strtolower($cRef)] ?? null;
        }
        if (!$cObj && $defaultCollegeId && isset($collegeMap[$defaultCollegeId])) {
            $cObj = $collegeMap[$defaultCollegeId];
        }

        $collegeId = $cObj ? $cObj['id'] : $fallbackCollegeId;
        $staffId = ($cObj && !empty($cObj['staff_id'])) ? $cObj['staff_id'] : $fallbackStaffId;

        $uniqueId = generateUniqueId('TRN', 'trainers', 'trainer_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        try {
            $db->beginTransaction();

            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, plain_password, role, email, phone, status) VALUES (?, ?, ?, ?, 'trainer', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $password, $email, $mobile]);
            $userId = $db->lastInsertId();

            $trStmt = $db->prepare("INSERT INTO trainers (
                user_id, trainer_id, college_id, staff_id, full_name, first_name, last_name,
                gender, dob, mobile, email, address, qualification, specialization, experience, joining_date,
                skills, certifications, plain_password, status
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, 'active'
            )");

            $trStmt->execute([
                $userId,
                $uniqueId,
                $collegeId,
                $staffId,
                $fullName,
                $row['first_name'] ?? '',
                $row['last_name'] ?? '',
                $row['gender'] ?? 'Male',
                !empty($row['dob']) ? $row['dob'] : NULL,
                $mobile,
                $email,
                $row['address'] ?? '',
                $row['qualification'] ?? '',
                $row['specialization'] ?? '',
                $row['experience'] ?? '',
                !empty($row['joining_date']) ? $row['joining_date'] : NULL,
                $row['skills'] ?? '',
                $row['certifications'] ?? '',
                $password
            ]);

            $db->commit();
            $successCount++;
            $results[] = [
                'row' => $rowNum,
                'full_name' => $fullName,
                'email' => $email,
                'trainer_id' => $uniqueId,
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

    logActivity($authUser['user_id'], $authUser['role'], 'Bulk Excel Trainer Import', "Imported $successCount trainers ($skippedCount skipped, $failedCount failed).");

    sendResponse(true, "Trainer Excel import processed: $successCount imported, $skippedCount skipped, $failedCount failed", [
        'imported_count' => $successCount,
        'skipped_count' => $skippedCount,
        'failed_count' => $failedCount,
        'total_processed' => count($rows),
        'results' => $results
    ]);
}
