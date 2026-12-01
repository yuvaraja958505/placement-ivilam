<?php
// Students Management API Endpoint (Scoped for Admin, Staff, College, Trainer, Student)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

// Auto-ensure plain_password column exists
try { $db->exec("ALTER TABLE users ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'student123'"); } catch (Exception $e) {}
try { $db->exec("ALTER TABLE students ADD COLUMN `plain_password` VARCHAR(100) NULL DEFAULT 'student123'"); } catch (Exception $e) {}

if ($method === 'GET') {
    $id = intval($_GET['id'] ?? 0);
    $search = trim($_GET['search'] ?? '');
    $placementStatus = trim($_GET['placement_status'] ?? '');
    
    // Single Student Details Request (by student ID or current logged-in user)
    if ($id > 0 || $authUser['role'] === 'student') {
        if ($authUser['role'] === 'student') {
            $stmt = $db->prepare("SELECT s.*, COALESCE(u.plain_password, s.plain_password, 'student123') as plain_password, c.college_name, c.college_id as college_code, t.full_name as trainer_name, t.trainer_id as trainer_code, st.full_name as staff_name FROM students s LEFT JOIN users u ON s.user_id = u.id LEFT JOIN colleges c ON s.college_id = c.id LEFT JOIN trainers t ON (s.trainer_id = t.id OR s.trainer_id = t.user_id OR s.trainer_id = t.trainer_id) LEFT JOIN staff st ON (s.staff_id = st.id OR s.staff_id = st.user_id) WHERE s.user_id = ?");
            $stmt->execute([$authUser['user_id']]);
        } else {
            $stmt = $db->prepare("SELECT s.*, COALESCE(u.plain_password, s.plain_password, 'student123') as plain_password, c.college_name, c.college_id as college_code, t.full_name as trainer_name, t.trainer_id as trainer_code, st.full_name as staff_name FROM students s LEFT JOIN users u ON s.user_id = u.id LEFT JOIN colleges c ON s.college_id = c.id LEFT JOIN trainers t ON (s.trainer_id = t.id OR s.trainer_id = t.user_id OR s.trainer_id = t.trainer_id) LEFT JOIN staff st ON (s.staff_id = st.id OR s.staff_id = st.user_id) WHERE s.id = ?");
            $stmt->execute([$id]);
        }
        
        $student = $stmt->fetch();
        if (!$student && $authUser['role'] !== 'student') sendResponse(false, 'Student not found', null, 404);

        if ($student && $authUser['role'] === 'trainer') {
            $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
            $trnQ->execute([$authUser['user_id']]);
            $trainerId = $trnQ->fetchColumn();
            if ($student['trainer_id'] != $trainerId) {
                sendResponse(false, 'Unauthorized. You can only view students assigned to you.', null, 403);
            }
        }
        
        if ($student) {
            // Fetch all uploaded KYC documents for this student
            $kycStmt = $db->prepare("SELECT * FROM kyc_records WHERE user_id = ? OR user_id = ? OR kyc_id LIKE ? ORDER BY id DESC");
            $kycStmt->execute([$student['user_id'], $student['id'], "%{$student['student_id']}%"]);
            $student['kyc_documents'] = $kycStmt->fetchAll();
            
            sendResponse(true, 'Student profile retrieved', $student);
        }
    }

    // List Query with Scoped Access
    $query = "SELECT s.*, 
              COALESCE(NULLIF(s.full_name, ''), u.username, 'Student') as full_name,
              c.college_name, t.full_name as trainer_name, st.full_name as staff_name
              FROM students s
              LEFT JOIN users u ON s.user_id = u.id
              LEFT JOIN colleges c ON s.college_id = c.id
              LEFT JOIN trainers t ON (s.trainer_id = t.id OR s.trainer_id = t.user_id OR s.trainer_id = t.trainer_id)
              LEFT JOIN staff st ON (s.staff_id = st.id OR s.staff_id = st.user_id)";
              
    $where = [];
    $params = [];
    
    if ($authUser['role'] === 'staff') {
        $stfQ = $db->prepare("SELECT id FROM staff WHERE user_id = ?");
        $stfQ->execute([$authUser['user_id']]);
        $staffId = $stfQ->fetchColumn();
        $where[] = "s.staff_id = :staff_id";
        $params[':staff_id'] = $staffId;
    } else if ($authUser['role'] === 'college') {
        $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
        $colQ->execute([$authUser['user_id']]);
        $collegeId = $colQ->fetchColumn();
        $where[] = "s.college_id = :college_id";
        $params[':college_id'] = $collegeId;
    } else if ($authUser['role'] === 'trainer') {
        $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
        $trnQ->execute([$authUser['user_id']]);
        $trainerId = $trnQ->fetchColumn();

        if ($trainerId) {
            $where[] = "s.trainer_id = :trainer_id";
            $params[':trainer_id'] = $trainerId;
        } else {
            $where[] = "1 = 0";
        }
    }
    
    if (!empty($placementStatus)) {
        $where[] = "s.placement_status = :p_status";
        $params[':p_status'] = $placementStatus;
    }
    
    if (!empty($search)) {
        $where[] = "(s.full_name LIKE :s OR s.student_id LIKE :s OR s.email LIKE :s OR s.department LIKE :s OR c.college_name LIKE :s)";
        $params[':s'] = "%$search%";
    }
    
    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }
    
    $stmt = $db->prepare($query . " ORDER BY s.id DESC");
    $stmt->execute($params);
    $students = $stmt->fetchAll();
    
    sendResponse(true, 'Students list retrieved', $students);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'update_profile';
    
    if ($action === 'create') {
        if (!in_array($authUser['role'], ['admin', 'staff', 'college', 'trainer'])) {
            sendResponse(false, 'Unauthorized to add students.', null, 403);
        }
        
        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $password = trim($input['password'] ?? 'student123');
        $trainerId = $input['trainer_id'] ?? null;
        
        if ($authUser['role'] === 'trainer') {
            $trnQ = $db->prepare("SELECT id, college_id, staff_id FROM trainers WHERE user_id = ?");
            $trnQ->execute([$authUser['user_id']]);
            $tData = $trnQ->fetch();
            $trainerId = $tData['id'] ?? null;
            $collegeId = $tData['college_id'] ?? null;
            $staffId = $tData['staff_id'] ?? null;
        } else {
            if ($trainerId) {
                $tQ = $db->prepare("SELECT id, college_id, staff_id FROM trainers WHERE id = ?");
                $tQ->execute([$trainerId]);
                $tData = $tQ->fetch();
                $collegeId = $tData['college_id'] ?? 1;
                $staffId = $tData['staff_id'] ?? 1;
            } else {
                $firstTrn = $db->query("SELECT id, college_id, staff_id FROM trainers LIMIT 1")->fetch();
                if ($firstTrn) {
                    $trainerId = $firstTrn['id'];
                    $collegeId = $firstTrn['college_id'];
                    $staffId = $firstTrn['staff_id'];
                } else {
                    $trainerId = 1;
                    $collegeId = 1;
                    $staffId = 1;
                }
            }
        }
        
        if (empty($fullName) || empty($email) || empty($mobile)) {
            sendResponse(false, 'Full Name, Email and Mobile number are required.');
        }

        $chkUser = $db->prepare("SELECT unique_id FROM users WHERE email = ? LIMIT 1");
        $chkUser->execute([$email]);
        if ($ex = $chkUser->fetch()) {
            sendResponse(false, "An account with email '$email' already exists in the system (Login ID: {$ex['unique_id']}).");
        }
        
        $uniqueId = generateUniqueId('STU', 'students', 'student_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);
        
        $db->beginTransaction();
        try {
            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, plain_password, role, email, phone, status) VALUES (?, ?, ?, ?, 'student', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $password, $email, $mobile]);
            $userId = $db->lastInsertId();
            
            $stStmt = $db->prepare("INSERT INTO students (user_id, student_id, trainer_id, college_id, staff_id, full_name, plain_password, gender, dob, blood_group, aadhar_number, mobile, alt_mobile, email, address, city, state, pincode, department, course, degree, specialization, register_number, admission_number, academic_year, year_of_study, semester, cgpa, percentage, sslc_percentage, hsc_percentage, backlogs, technical_skills, soft_skills, languages, tools, certifications, projects, internships, preferred_job_role, preferred_location, expected_salary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stStmt->execute([
                $userId, $uniqueId, $trainerId ?: 1, $collegeId ?: 1, $staffId ?: 1,
                $fullName, $password, $input['gender'] ?? '', $input['dob'] ?? NULL, $input['blood_group'] ?? '',
                $input['aadhar_number'] ?? '',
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
            
            $db->commit();
            logActivity($authUser['user_id'], $authUser['role'], 'Student Registered', "Registered student $uniqueId ($fullName).");
            
            sendResponse(true, "Student $uniqueId registered successfully", ['student_id' => $uniqueId]);
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to add student: ' . $e->getMessage());
        }
    }
    
    if ($action === 'approve') {
        if (!in_array($authUser['role'], ['trainer', 'admin', 'staff', 'college'])) {
            sendResponse(false, 'Unauthorized to approve student KYC.', null, 403);
        }
        $studentId = $input['id'] ?? 0;
        if (!$studentId) sendResponse(false, 'Invalid student ID.');

        $db->prepare("UPDATE students SET kyc_status = 'verified' WHERE id = ?")->execute([$studentId]);

        // Sync user_id & kyc_records
        $stQ = $db->prepare("SELECT user_id, student_id FROM students WHERE id = ?");
        $stQ->execute([$studentId]);
        $stData = $stQ->fetch();
        if ($stData) {
            $uId = $stData['user_id'];
            if ($uId) {
                $db->prepare("UPDATE users SET status = 'active' WHERE id = ?")->execute([$uId]);
                $db->prepare("UPDATE kyc_records SET status = 'verified' WHERE user_id = ?")->execute([$uId]);
            }
            $db->prepare("UPDATE kyc_records SET status = 'verified' WHERE kyc_id LIKE ?")->execute(["%{$stData['student_id']}%"]);
        }

        logActivity($authUser['user_id'], $authUser['role'], 'Student KYC Approved', "Approved & verified KYC for student ID $studentId.");
        sendResponse(true, 'Student KYC approved and verified successfully!');
    } else if ($action === 'reject') {
        if (!in_array($authUser['role'], ['trainer', 'admin', 'staff', 'college'])) {
            sendResponse(false, 'Unauthorized to reject student KYC.', null, 403);
        }
        $studentId = $input['id'] ?? 0;
        $reason = trim($input['reason'] ?? 'KYC documents unverified');
        if (!$studentId) sendResponse(false, 'Invalid student ID.');

        $db->prepare("UPDATE students SET kyc_status = 'rejected' WHERE id = ?")->execute([$studentId]);
        
        $stQ = $db->prepare("SELECT user_id FROM students WHERE id = ?");
        $stQ->execute([$studentId]);
        $uId = $stQ->fetchColumn();
        if ($uId) {
            $db->prepare("UPDATE kyc_records SET status = 'rejected', rejection_reason = ? WHERE user_id = ?")->execute([$reason, $uId]);
        }

        logActivity($authUser['user_id'], $authUser['role'], 'Student KYC Rejected', "Rejected KYC for student ID $studentId. Reason: $reason");
        sendResponse(true, 'Student KYC status set to rejected.');
    } else if ($action === 'update' || $action === 'update_profile') {
        $studentId = 0;
        if ($authUser['role'] === 'student') {
            $stQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
            $stQ->execute([$authUser['user_id']]);
            $studentId = $stQ->fetchColumn();
        } else {
            $studentId = $input['id'] ?? 0;
        }

        if (!$studentId) sendResponse(false, 'Invalid student record');

        // Auto-ensure extra columns exist in students table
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

        $stmt = $db->prepare("UPDATE students SET 
            full_name = ?, first_name = ?, last_name = ?, aadhar_number = ?, pan_number = ?, dob = ?, age = ?, 
            gender = ?, category = ?, pwd_status = ?, email = ?, mobile = ?, alt_mobile = ?, country = ?, 
            state = ?, district = ?, city = ?, address = ?, zip_code = ?, university = ?, 
            department = ?, course = ?, programme_duration = ?, passing_year = ?, 
            father_name = ?, father_phone = ?, annual_income = ?, mother_name = ?, 
            family_employment = ?, employee_check = ?, experience = ?, preferred_job_role = ?, operator_role = ?,
            training_location = ?, course_id = ?, batch_id = ?, training_status = ?, center_name = ?,
            bank_name = ?, branch_name = ?, account_number = ?, ifsc_code = ?, account_holder_name = ?,
            kyc_status = COALESCE(?, kyc_status), placement_status = COALESCE(?, placement_status),
            placed_company = COALESCE(?, placed_company), placed_package = COALESCE(?, placed_package),
            trainer_id = COALESCE(?, trainer_id), college_id = COALESCE(?, college_id), status = COALESCE(?, status)
            WHERE id = ?");

        $fullName = trim($input['full_name'] ?? '');
        if (empty($fullName)) {
            $fullName = trim(($input['first_name'] ?? '') . ' ' . ($input['last_name'] ?? ''));
        }

        $stmt->execute([
            $fullName,
            $input['first_name'] ?? '', $input['last_name'] ?? '', $input['aadhar_number'] ?? '', $input['pan_number'] ?? '',
            !empty($input['dob']) ? $input['dob'] : NULL, $input['age'] ?? 20, $input['gender'] ?? 'Male',
            $input['category'] ?? 'GC', $input['pwd_status'] ?? 'No', $input['email'] ?? '',
            $input['mobile'] ?? '', $input['alt_mobile'] ?? '', $input['country'] ?? 'India', $input['state'] ?? '',
            $input['district'] ?? '', $input['city'] ?? '', $input['address'] ?? '',
            $input['zip_code'] ?? '', $input['university'] ?? '', $input['department'] ?? '',
            $input['course'] ?? '', $input['programme_duration'] ?? '', $input['passing_year'] ?? '',
            $input['father_name'] ?? '', $input['father_phone'] ?? '', $input['annual_income'] ?? '',
            $input['mother_name'] ?? '', $input['family_employment'] ?? '', $input['employee_check'] ?? '',
            $input['experience'] ?? '', $input['preferred_job_role'] ?? '', $input['operator_role'] ?? '',
            $input['training_location'] ?? '', $input['course_id'] ?? '', $input['batch_id'] ?? '',
            $input['training_status'] ?? '', $input['center_name'] ?? '',
            $input['bank_name'] ?? '', $input['branch_name'] ?? '', $input['account_number'] ?? '',
            $input['ifsc_code'] ?? '', $input['account_holder_name'] ?? '',
            !empty($input['kyc_status']) ? $input['kyc_status'] : NULL,
            !empty($input['placement_status']) ? $input['placement_status'] : NULL,
            !empty($input['placed_company']) ? $input['placed_company'] : NULL,
            !empty($input['placed_package']) ? $input['placed_package'] : NULL,
            !empty($input['trainer_id']) ? $input['trainer_id'] : NULL,
            !empty($input['college_id']) ? $input['college_id'] : NULL,
            !empty($input['status']) ? $input['status'] : NULL,
            $studentId
        ]);

        // Check if password needs to be updated
        $newPass = trim($input['password'] ?? $input['new_password'] ?? '');
        if (!empty($newPass)) {
            $newHash = password_hash($newPass, PASSWORD_BCRYPT);
            $db->prepare("UPDATE users u JOIN students s ON s.user_id = u.id SET u.password_hash = ?, u.plain_password = ? WHERE s.id = ?")->execute([$newHash, $newPass, $studentId]);
            $db->prepare("UPDATE students SET plain_password = ? WHERE id = ?")->execute([$newPass, $studentId]);
        }

        logActivity($authUser['user_id'], $authUser['role'], 'Student Profile Updated', "Updated student profile & password details.");
        sendResponse(true, 'Student profile & password updated successfully!');
    }
}
