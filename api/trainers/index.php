<?php
// Trainers Management API Endpoint (Scoped for Admin, Staff, College, Trainer)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

// Auto-ensure plain_password column exists
try { $db->exec("ALTER TABLE users ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'trainer123'"); } catch (Exception $e) {}
try { $db->exec("ALTER TABLE trainers ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'trainer123'"); } catch (Exception $e) {}

if ($method === 'GET') {
    $search = trim($_GET['search'] ?? '');

    $query = "SELECT t.*, 
              COALESCE(u.plain_password, t.plain_password, 'trainer123') as plain_password,
              COALESCE(c.college_name, 'Unassigned College') as college_name, 
              c.college_id as college_code, 
              COALESCE(st.full_name, 'System Administrator') as staff_name,
              (SELECT COUNT(*) FROM students s WHERE s.trainer_id = t.id) as total_students,
              (SELECT COUNT(*) FROM students s WHERE s.trainer_id = t.id AND s.placement_status = 'placed') as placed_students,
              (SELECT COUNT(*) FROM students s WHERE s.trainer_id = t.id AND s.kyc_status = 'pending') as pending_kyc
              FROM trainers t
              LEFT JOIN users u ON (t.user_id = u.id OR t.trainer_id = u.unique_id)
              LEFT JOIN colleges c ON t.college_id = c.id
              LEFT JOIN staff st ON t.staff_id = st.id";

    $params = [];
    $where = [];

    if (!empty($_GET['id'])) {
        $where[] = "t.id = :id_filter";
        $params[':id_filter'] = $_GET['id'];
    }

    if ($authUser['role'] === 'staff') {
        if (!empty($_GET['staff_id'])) {
            $where[] = "(t.staff_id = :staff_id OR t.college_id IN (SELECT id FROM colleges WHERE staff_id = :staff_id_col))";
            $params[':staff_id'] = $_GET['staff_id'];
            $params[':staff_id_col'] = $_GET['staff_id'];
        }
    } else if ($authUser['role'] === 'college') {
        $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
        $colQ->execute([$authUser['user_id']]);
        $collegeId = $colQ->fetchColumn();
        if ($collegeId) {
            $where[] = "t.college_id = :college_id";
            $params[':college_id'] = $collegeId;
        }
    } else if ($authUser['role'] === 'trainer') {
        $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
        $trnQ->execute([$authUser['user_id']]);
        $trainerId = $trnQ->fetchColumn();
        if ($trainerId) {
            $where[] = "t.id = :trainer_id";
            $params[':trainer_id'] = $trainerId;
        }
    }

    if (!empty($_GET['college_id']) && $_GET['college_id'] !== 'all') {
        $where[] = "t.college_id = :col_filter";
        $params[':col_filter'] = $_GET['college_id'];
    }

    if (!empty($_GET['status']) && $_GET['status'] !== 'all') {
        $where[] = "t.kyc_status = :status_filter";
        $params[':status_filter'] = $_GET['status'];
    }

    if (!empty($search)) {
        $where[] = "(t.full_name LIKE :s OR t.trainer_id LIKE :s OR t.email LIKE :s OR t.skills LIKE :s OR t.specialization LIKE :s OR c.college_name LIKE :s)";
        $params[':s'] = "%$search%";
    }

    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }

    $stmt = $db->prepare($query . " ORDER BY t.id DESC");
    $stmt->execute($params);
    $trainers = $stmt->fetchAll();

    foreach ($trainers as &$tr) {
        $kycStmt = $db->prepare("SELECT * FROM kyc_records WHERE user_id = ?");
        $kycStmt->execute([$tr['user_id']]);
        $tr['kyc_documents'] = $kycStmt->fetchAll();
    }

    sendResponse(true, 'Trainers list retrieved', $trainers);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';

    if ($action === 'approve') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Unauthorized to approve trainers.', null, 403);
        }
        $trainerId = $input['id'] ?? null;
        if (!$trainerId) {
            sendResponse(false, 'Trainer ID is required.');
        }
        $db->prepare("UPDATE trainers SET kyc_status = 'verified', status = 'active' WHERE id = ?")->execute([$trainerId]);
        
        // Sync user status if associated
        $trn = $db->prepare("SELECT user_id FROM trainers WHERE id = ?");
        $trn->execute([$trainerId]);
        $uId = $trn->fetchColumn();
        if ($uId) {
            $db->prepare("UPDATE users SET status = 'active' WHERE id = ?")->execute([$uId]);
            $db->prepare("UPDATE kyc_records SET status = 'verified' WHERE user_id = ?")->execute([$uId]);
        }

        logActivity($authUser['user_id'], $authUser['role'], 'Trainer KYC Approved', "Approved and verified KYC for trainer ID $trainerId.");
        sendResponse(true, 'Trainer KYC approved and verified successfully!');
    } else if ($action === 'reject') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Unauthorized to reject trainers.', null, 403);
        }
        $trainerId = $input['id'] ?? null;
        if (!$trainerId) {
            sendResponse(false, 'Trainer ID is required.');
        }
        $reason = trim($input['reason'] ?? 'KYC documents unverified');
        $db->prepare("UPDATE trainers SET kyc_status = 'rejected' WHERE id = ?")->execute([$trainerId]);
        logActivity($authUser['user_id'], $authUser['role'], 'Trainer KYC Rejected', "Rejected KYC for trainer ID $trainerId. Reason: $reason");
        sendResponse(true, 'Trainer KYC status set to rejected.');
    } else if ($action === 'create') {
        if (!in_array($authUser['role'], ['admin', 'staff', 'college'])) {
            sendResponse(false, 'Unauthorized to add trainers.', null, 403);
        }

        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $password = trim($input['password'] ?? 'trainer123');
        $collegeId = $input['college_id'] ?? null;

        if ($authUser['role'] === 'college') {
            $colQ = $db->prepare("SELECT id, staff_id FROM colleges WHERE user_id = ?");
            $colQ->execute([$authUser['user_id']]);
            $cData = $colQ->fetch();
            $collegeId = $cData['id'] ?? null;
            $staffId = $cData['staff_id'] ?? null;
        } else {
            if (!empty($collegeId)) {
                $cQ = $db->prepare("SELECT staff_id FROM colleges WHERE id = ?");
                $cQ->execute([$collegeId]);
                $staffId = $cQ->fetchColumn() ?: 1;
            } else {
                $firstCol = $db->query("SELECT id, staff_id FROM colleges LIMIT 1")->fetch();
                if ($firstCol) {
                    $collegeId = $firstCol['id'];
                    $staffId = $firstCol['staff_id'];
                }
            }
        }

        if (empty($fullName) || empty($email) || empty($mobile)) {
            sendResponse(false, 'Full Name, Email, and Mobile are required.');
        }
        if (empty($collegeId)) {
            sendResponse(false, 'Please add at least one College to the system before registering a Trainer.');
        }

        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            sendResponse(false, "An account with email '$email' already exists in the system (Login ID: {$ex['unique_id']}).");
        }

        $uniqueId = generateUniqueId('TRN', 'trainers', 'trainer_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        $db->beginTransaction();
        try {
            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, plain_password, role, email, phone, status) VALUES (?, ?, ?, ?, 'trainer', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $password, $email, $mobile]);
            $userId = $db->lastInsertId();

            $trStmt = $db->prepare("INSERT INTO trainers (user_id, trainer_id, college_id, staff_id, full_name, gender, dob, mobile, email, address, qualification, specialization, experience, joining_date, skills, plain_password) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $trStmt->execute([
                $userId,
                $uniqueId,
                $collegeId,
                $staffId,
                $fullName,
                $input['gender'] ?? '',
                $input['dob'] ?? NULL,
                $mobile,
                $email,
                $input['address'] ?? '',
                $input['qualification'] ?? '',
                $input['specialization'] ?? '',
                $input['experience'] ?? '',
                $input['joining_date'] ?? NULL,
                $input['skills'] ?? '',
                $password
            ]);

            $db->commit();
            logActivity($authUser['user_id'], $authUser['role'], 'Trainer Registered', "Registered trainer $uniqueId ($fullName).");

            sendResponse(true, "Trainer $uniqueId registered successfully", ['trainer_id' => $uniqueId]);
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to add trainer: ' . $e->getMessage());
        }
    } else if ($action === 'update') {
        $trainerId = $input['id'] ?? null;
        if ($authUser['role'] === 'trainer') {
            $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
            $trnQ->execute([$authUser['user_id']]);
            $trainerId = $trnQ->fetchColumn();
        }

        if (!$trainerId) {
            sendResponse(false, 'Trainer record not found.');
        }

        // Auto-ensure extra profile columns exist in trainers table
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
            'account_holder_name' => 'VARCHAR(150) NULL'
        ];
        foreach ($cols as $col => $def) {
            try {
                $db->exec("ALTER TABLE trainers ADD COLUMN `$col` $def");
            } catch (Exception $e) {
            }
        }

        $fullName = trim($input['full_name'] ?? '');
        if (empty($fullName)) {
            $fullName = trim(($input['first_name'] ?? '') . ' ' . ($input['last_name'] ?? ''));
        }
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');

        if (empty($fullName) || empty($email) || empty($mobile)) {
            sendResponse(false, 'Full Name, Email, and Mobile are required.');
        }

        try {
            $uStmt = $db->prepare("UPDATE trainers SET 
                full_name = ?, first_name = ?, last_name = ?, aadhar_number = ?, pan_number = ?, dob = ?, age = ?, 
                gender = ?, category = ?, pwd_status = ?, email = ?, mobile = ?, country = ?, 
                state = ?, district = ?, city = ?, address = ?, zip_code = ?, university = ?, 
                department = ?, course = ?, programme_duration = ?, passing_year = ?, 
                father_name = ?, father_phone = ?, annual_income = ?, mother_name = ?, 
                family_employment = ?, employee_check = ?, qualification = ?, specialization = ?, 
                experience = ?, skills = ?, certifications = ?, operator_role = ?, training_location = ?, 
                course_id = ?, batch_id = ?, training_status = ?, center_name = ?,
                bank_name = ?, branch_name = ?, account_number = ?, ifsc_code = ?, account_holder_name = ?,
                college_id = COALESCE(?, college_id), kyc_status = COALESCE(?, kyc_status), status = COALESCE(?, status)
                WHERE id = ?");

            $uStmt->execute([
                $fullName,
                $input['first_name'] ?? '',
                $input['last_name'] ?? '',
                $input['aadhar_number'] ?? '',
                $input['pan_number'] ?? '',
                !empty($input['dob']) ? $input['dob'] : NULL,
                $input['age'] ?? 25,
                $input['gender'] ?? 'Male',
                $input['category'] ?? 'GC',
                $input['pwd_status'] ?? 'No',
                $email,
                $mobile,
                $input['country'] ?? 'India',
                $input['state'] ?? '',
                $input['district'] ?? '',
                $input['city'] ?? '',
                $input['address'] ?? '',
                $input['zip_code'] ?? '',
                $input['university'] ?? '',
                $input['department'] ?? '',
                $input['course'] ?? '',
                $input['programme_duration'] ?? '',
                $input['passing_year'] ?? '',
                $input['father_name'] ?? '',
                $input['father_phone'] ?? '',
                $input['annual_income'] ?? '',
                $input['mother_name'] ?? '',
                $input['family_employment'] ?? '',
                $input['employee_check'] ?? '',
                $input['qualification'] ?? '',
                $input['specialization'] ?? '',
                $input['experience'] ?? '',
                $input['skills'] ?? '',
                $input['certifications'] ?? '',
                $input['operator_role'] ?? '',
                $input['training_location'] ?? '',
                $input['course_id'] ?? '',
                $input['batch_id'] ?? '',
                $input['training_status'] ?? '',
                $input['center_name'] ?? '',
                $input['bank_name'] ?? '',
                $input['branch_name'] ?? '',
                $input['account_number'] ?? '',
                $input['ifsc_code'] ?? '',
                $input['account_holder_name'] ?? '',
                !empty($input['college_id']) ? $input['college_id'] : NULL,
                !empty($input['kyc_status']) ? $input['kyc_status'] : NULL,
                !empty($input['status']) ? $input['status'] : NULL,
                $trainerId
            ]);

            // Also sync users table email & phone
            $db->prepare("UPDATE users u JOIN trainers t ON t.user_id = u.id SET u.email = ?, u.phone = ? WHERE t.id = ?")->execute([$email, $mobile, $trainerId]);

            // Sync password if provided
            $newPass = trim($input['plain_password'] ?? $input['password'] ?? '');
            if (!empty($newPass)) {
                $newHash = password_hash($newPass, PASSWORD_BCRYPT);
                $db->prepare("UPDATE users u JOIN trainers t ON (t.user_id = u.id OR t.trainer_id = u.unique_id) SET u.password_hash = ?, u.plain_password = ? WHERE t.id = ?")->execute([$newHash, $newPass, $trainerId]);
                $db->prepare("UPDATE trainers SET plain_password = ? WHERE id = ?")->execute([$newPass, $trainerId]);
            }

            logActivity($authUser['user_id'], $authUser['role'], 'Trainer Profile Updated', "Updated profile for trainer ID $trainerId.");
            sendResponse(true, 'Trainer profile details saved successfully!');
        } catch (Exception $e) {
            sendResponse(false, 'Failed to update trainer profile: ' . $e->getMessage());
        }
    } else if ($action === 'reset_password') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Unauthorized to reset password.', null, 403);
        }
        $trainerId = $input['id'] ?? null;
        $newPass = trim($input['password'] ?? 'trainer123');
        if (!$trainerId) {
            sendResponse(false, 'Trainer ID is required.');
        }
        $newHash = password_hash($newPass, PASSWORD_BCRYPT);
        $db->prepare("UPDATE users u JOIN trainers t ON (t.user_id = u.id OR t.trainer_id = u.unique_id) SET u.password_hash = ?, u.plain_password = ? WHERE t.id = ?")->execute([$newHash, $newPass, $trainerId]);
        $db->prepare("UPDATE trainers SET plain_password = ? WHERE id = ?")->execute([$newPass, $trainerId]);
        logActivity($authUser['user_id'], $authUser['role'], 'Trainer Password Reset', "Reset password for trainer ID $trainerId.");
        sendResponse(true, 'Trainer password reset successfully!', ['plain_password' => $newPass]);
    }
}

