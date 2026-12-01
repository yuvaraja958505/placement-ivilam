<?php
// Staff Management API Endpoint (CRUD for Staff)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $search = trim($_GET['search'] ?? '');
    $query = "SELECT s.*, u.username, u.status as user_status,
              (SELECT COUNT(*) FROM colleges c WHERE c.staff_id = s.id) as college_count,
              (SELECT COUNT(*) FROM students st WHERE st.staff_id = s.id) as total_students
              FROM staff s
              JOIN users u ON s.user_id = u.id";
              
    if (!empty($search)) {
        $query .= " WHERE s.full_name LIKE :s OR s.staff_id LIKE :s OR s.email LIKE :s OR s.department LIKE :s";
        $stmt = $db->prepare($query . " ORDER BY s.id DESC");
        $stmt->execute([':s' => "%$search%"]);
    } else {
        $stmt = $db->query($query . " ORDER BY s.id DESC");
    }
    
    $staffList = $stmt->fetchAll();
    sendResponse(true, 'Staff accounts retrieved', $staffList);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';
    
    if ($action === 'create') {
        $fullName = trim($input['full_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $department = trim($input['department'] ?? 'Placement Cell');
        $designation = trim($input['designation'] ?? 'Placement Coordinator');
        $password = trim($input['password'] ?? 'staff123');
        
        if (empty($fullName) || empty($email) || empty($mobile)) {
            sendResponse(false, 'Full Name, Email and Mobile are required.');
        }
        
        $uniqueId = generateUniqueId('STF', 'staff', 'staff_id');
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);
        
        $db->beginTransaction();
        try {
            $uStmt = $db->prepare("INSERT INTO users (unique_id, username, password_hash, role, email, phone, status) VALUES (?, ?, ?, 'staff', ?, ?, 'active')");
            $uStmt->execute([$uniqueId, $uniqueId, $passwordHash, $email, $mobile]);
            $userId = $db->lastInsertId();
            
            $sStmt = $db->prepare("INSERT INTO staff (user_id, staff_id, full_name, email, mobile, department, designation, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            $sStmt->execute([$userId, $uniqueId, $fullName, $email, $mobile, $department, $designation, $authUser['user_id']]);
            
            $db->commit();
            logActivity($authUser['user_id'], 'admin', 'Staff Created', "Created Staff account $uniqueId ($fullName).");
            
            sendResponse(true, "Staff account $uniqueId created successfully", ['staff_id' => $uniqueId]);
        } catch (Exception $e) {
            $db->rollBack();
            sendResponse(false, 'Failed to create staff: ' . $e->getMessage());
        }
    }
    
    if ($action === 'update') {
        $id = $input['id'] ?? 0;
        $fullName = trim($input['full_name'] ?? '');
        $mobile = trim($input['mobile'] ?? '');
        $department = trim($input['department'] ?? '');
        $designation = trim($input['designation'] ?? '');
        $status = $input['status'] ?? 'active';
        
        $stmt = $db->prepare("UPDATE staff SET full_name = ?, mobile = ?, department = ?, designation = ?, status = ? WHERE id = ?");
        $stmt->execute([$fullName, $mobile, $department, $designation, $status, $id]);
        
        logActivity($authUser['user_id'], 'admin', 'Staff Updated', "Updated Staff account ID: $id.");
        sendResponse(true, 'Staff account updated successfully.');
    }
    
    if ($action === 'reset_password') {
        $id = $input['id'] ?? 0;
        $newPassword = trim($input['password'] ?? 'staff123');
        $hash = password_hash($newPassword, PASSWORD_BCRYPT);
        
        $stmt = $db->prepare("UPDATE users u JOIN staff s ON u.id = s.user_id SET u.password_hash = ? WHERE s.id = ?");
        $stmt->execute([$hash, $id]);
        
        logActivity($authUser['user_id'], 'admin', 'Password Reset', "Reset password for Staff ID: $id.");
        sendResponse(true, "Staff password reset successfully to: $newPassword");
    }
    
    if ($action === 'delete' || $action === 'deactivate') {
        $id = $input['id'] ?? 0;
        $stmt = $db->prepare("UPDATE staff SET status = 'inactive' WHERE id = ?");
        $stmt->execute([$id]);
        
        $stmtU = $db->prepare("UPDATE users u JOIN staff s ON u.id = s.user_id SET u.status = 'inactive' WHERE s.id = ?");
        $stmtU->execute([$id]);
        
        logActivity($authUser['user_id'], 'admin', 'Staff Deactivated', "Deactivated Staff account ID: $id.");
        sendResponse(true, 'Staff account deactivated.');
    }
}
