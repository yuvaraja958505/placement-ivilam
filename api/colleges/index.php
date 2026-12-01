<?php
// Colleges Management API Endpoint (Scoped for Admin, Staff, College)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (isset($_GET['id']) && is_numeric($_GET['id'])) {
        $collegeId = (int) $_GET['id'];

        $cStmt = $db->prepare("SELECT c.*, st.full_name as assigned_staff_name, st.staff_id as staff_code,
                  (SELECT COUNT(*) FROM trainers t WHERE t.college_id = c.id) as total_trainers,
                  (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id) as total_students,
                  (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id AND s.placement_status = 'placed') as placed_students,
                  (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id AND s.kyc_status = 'pending') as pending_kyc
                  FROM colleges c
                  LEFT JOIN staff st ON c.staff_id = st.id
                  WHERE c.id = ?");
        $cStmt->execute([$collegeId]);
        $college = $cStmt->fetch();

        if (!$college) {
            sendResponse(false, 'College not found.', null, 44);
        }

        // Fetch trainers
        $tStmt = $db->prepare("SELECT t.*, u.email as user_email, u.phone as user_phone FROM trainers t LEFT JOIN users u ON t.user_id = u.id WHERE t.college_id = ? ORDER BY t.id DESC");
        $tStmt->execute([$collegeId]);
        $trainers = $tStmt->fetchAll();

        // Fetch students
        $sStmt = $db->prepare("SELECT s.*, COALESCE(u.plain_password, s.plain_password, 'student123') as plain_password FROM students s LEFT JOIN users u ON s.user_id = u.id WHERE s.college_id = ? ORDER BY s.id DESC");
        $sStmt->execute([$collegeId]);
        $students = $sStmt->fetchAll();

        sendResponse(true, 'College details retrieved', [
            'college' => $college,
            'trainers' => $trainers,
            'students' => $students
        ]);
        return;
    }

    $search = trim($_GET['search'] ?? '');

    $query = "SELECT c.*, st.full_name as assigned_staff_name, st.staff_id as staff_code,
              (SELECT COUNT(*) FROM trainers t WHERE t.college_id = c.id) as total_trainers,
              (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id) as total_students,
              (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id AND s.placement_status = 'placed') as placed_students,
              (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id AND s.kyc_status = 'pending') as pending_kyc
              FROM colleges c
              LEFT JOIN staff st ON c.staff_id = st.id";

    $params = [];
    $where = [];

    // Role-based scoping
    if ($authUser['role'] === 'staff') {
        if (!empty($_GET['staff_id'])) {
            $where[] = "c.staff_id = :staff_id";
            $params[':staff_id'] = $_GET['staff_id'];
        }
    } else if ($authUser['role'] === 'college') {
        $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
        $colQ->execute([$authUser['user_id']]);
        $collegeId = $colQ->fetchColumn();
        $where[] = "c.id = :college_id";
        $params[':college_id'] = $collegeId;
    }

    if (!empty($search)) {
        $where[] = "(c.college_name LIKE :s OR c.college_id LIKE :s OR c.city LIKE :s OR c.email LIKE :s)";
        $params[':s'] = "%$search%";
    }

    $statusFilter = trim($_GET['status'] ?? '');
    if (!empty($statusFilter)) {
        $where[] = "c.kyc_status = :status_filter";
        $params[':status_filter'] = $statusFilter;
    }

    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }

    $stmt = $db->prepare($query . " ORDER BY c.id DESC");
    $stmt->execute($params);
    $colleges = $stmt->fetchAll();

    sendResponse(true, 'Colleges list retrieved', $colleges);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';

    if ($action === 'create') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can register new colleges directly.', null, 403);
        }

        $collegeName = trim($input['college_name'] ?? '');
        $collegeCode = trim($input['college_code'] ?? '');
        $email = trim($input['email'] ?? '');
        $password = trim($input['password'] ?? 'college123');
        $staffId = $input['staff_id'] ?? null;

        if ($authUser['role'] === 'staff') {
            $stfQ = $db->prepare("SELECT id FROM staff WHERE user_id = ?");
            $stfQ->execute([$authUser['user_id']]);
            $staffId = $stfQ->fetchColumn();
        }

        if (empty($collegeName) || empty($email) || empty($collegeCode) || empty($staffId)) {
            sendResponse(false, 'College Name, Code, Email and Staff Assignment are required.');
        }

        $uniqueId = generateUniqueId('COL', 'colleges', 'college_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        $db->beginTransaction();
        try {
            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, 'college', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $email, $input['contact_number'] ?? '']);
            $userId = $db->lastInsertId();

            $cStmt = $db->prepare("INSERT INTO colleges (user_id, college_id, staff_id, college_name, college_code, affiliation, university, address, city, state, pincode, contact_person, contact_number, email, website, establishment_year, principal_name, placement_officer, placement_officer_phone, placement_officer_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $cStmt->execute([
                $userId,
                $uniqueId,
                $staffId,
                $collegeName,
                $collegeCode,
                $input['affiliation'] ?? '',
                $input['university'] ?? '',
                $input['address'] ?? '',
                $input['city'] ?? '',
                $input['state'] ?? '',
                $input['pincode'] ?? '',
                $input['contact_person'] ?? '',
                $input['contact_number'] ?? '',
                $email,
                $input['website'] ?? '',
                $input['establishment_year'] ?? NULL,
                $input['principal_name'] ?? '',
                $input['placement_officer'] ?? '',
                $input['placement_officer_phone'] ?? '',
                $input['placement_officer_email'] ?? ''
            ]);

            $db->commit();
            logActivity($authUser['user_id'], $authUser['role'], 'College Registered', "Registered college $uniqueId ($collegeName).");

            sendResponse(true, "College $uniqueId registered successfully", ['college_id' => $uniqueId]);
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to register college: ' . $e->getMessage());
        }
    }

    if ($action === 'update') {
        $id = $input['id'] ?? 0;
        $collegeName = trim($input['college_name'] ?? '');
        $city = trim($input['city'] ?? '');
        $state = trim($input['state'] ?? '');
        $contactPerson = trim($input['contact_person'] ?? '');
        $contactNumber = trim($input['contact_number'] ?? '');
        $placementOfficer = trim($input['placement_officer'] ?? '');
        $status = $input['status'] ?? 'active';

        $stmt = $db->prepare("UPDATE colleges SET college_name = ?, city = ?, state = ?, contact_person = ?, contact_number = ?, placement_officer = ?, status = ? WHERE id = ?");
        $stmt->execute([$collegeName, $city, $state, $contactPerson, $contactNumber, $placementOfficer, $status, $id]);

        sendResponse(true, 'College details updated successfully.');
    }

    if ($action === 'approve') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can approve colleges.', null, 403);
        }

        $collegeId = (int) ($input['id'] ?? 0);
        $cStmt = $db->prepare("SELECT c.*, u.id as user_id FROM colleges c JOIN users u ON c.user_id = u.id WHERE c.id = ?");
        $cStmt->execute([$collegeId]);
        $college = $cStmt->fetch();

        if (!$college) {
            sendResponse(false, 'College not found.', null, 404);
        }

        $db->beginTransaction();
        try {
            $db->prepare("UPDATE colleges SET kyc_status = 'verified', status = 'active' WHERE id = ?")->execute([$collegeId]);
            $db->prepare("UPDATE users SET status = 'active' WHERE id = ?")->execute([$college['user_id']]);
            $db->prepare("UPDATE kyc_records SET status = 'verified', reviewed_by = ?, reviewed_at = NOW() WHERE user_id = ? AND status = 'pending'")
                ->execute([$authUser['user_id'], $college['user_id']]);

            $db->commit();
            logActivity($authUser['user_id'], $authUser['role'], 'College Approved', "Approved & verified college {$college['college_id']} ({$college['college_name']}). Login enabled.");

            sendResponse(true, "College {$college['college_id']} ({$college['college_name']}) has been approved and verified successfully. College ID login is now enabled.");
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to approve college: ' . $e->getMessage());
        }
    }

    if ($action === 'reject') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can reject colleges.', null, 403);
        }

        $collegeId = (int) ($input['id'] ?? 0);
        $reason = trim($input['reason'] ?? 'Registration criteria not met');

        $cStmt = $db->prepare("SELECT c.*, u.id as user_id FROM colleges c JOIN users u ON c.user_id = u.id WHERE c.id = ?");
        $cStmt->execute([$collegeId]);
        $college = $cStmt->fetch();

        if (!$college) {
            sendResponse(false, 'College not found.', null, 404);
        }

        $db->beginTransaction();
        try {
            $db->prepare("UPDATE colleges SET kyc_status = 'rejected', status = 'inactive' WHERE id = ?")->execute([$collegeId]);
            $db->prepare("UPDATE users SET status = 'inactive' WHERE id = ?")->execute([$college['user_id']]);
            $db->prepare("UPDATE kyc_records SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewed_at = NOW() WHERE user_id = ? AND status = 'pending'")
                ->execute([$reason, $authUser['user_id'], $college['user_id']]);

            $db->commit();
            logActivity($authUser['user_id'], $authUser['role'], 'College Rejected', "Rejected college {$college['college_id']}. Reason: $reason");

            sendResponse(true, "College {$college['college_id']} marked as rejected.");
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to reject college: ' . $e->getMessage());
        }
    }
}
