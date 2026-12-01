<?php
// Normal User Login (Staff ID / College ID / Trainer ID / Student ID + Password)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$input = getJsonInput();
$uniqueId = trim($input['unique_id'] ?? '');
$password = trim($input['password'] ?? '');

if (empty($uniqueId) || empty($password)) {
    sendResponse(false, 'Registration ID and Password are required.');
}

$db = Database::getConnection();

// Users can login via unique_id (STF-00001, COL-00001, TRN-00001, STU-00001) or username/email
$stmt = $db->prepare("SELECT * FROM users WHERE unique_id = ? OR username = ? OR email = ? LIMIT 1");
$stmt->execute([$uniqueId, $uniqueId, $uniqueId]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    sendResponse(false, 'Invalid Registration ID or Password.', null, 401);
}

if ($user['role'] === 'admin') {
    sendResponse(false, 'Admin account must login through /admin endpoint only.', null, 403);
}

if ($user['status'] !== 'active') {
    sendResponse(false, 'Your account is currently inactive. Please contact system administrator.', null, 403);
}

// Fetch role specific details
$profileName = $user['unique_id'];
$entityId = null;
$staffId = null;
$collegeId = null;

if ($user['role'] === 'staff') {
    $sStmt = $db->prepare("SELECT id, full_name FROM staff WHERE user_id = ?");
    $sStmt->execute([$user['id']]);
    $staff = $sStmt->fetch();
    if ($staff) {
        $profileName = $staff['full_name'];
        $entityId = $staff['id'];
    }
} else if ($user['role'] === 'college') {
    $cStmt = $db->prepare("SELECT id, college_name, staff_id, kyc_status, status FROM colleges WHERE user_id = ?");
    $cStmt->execute([$user['id']]);
    $col = $cStmt->fetch();
    if ($col) {
        if ($col['kyc_status'] !== 'verified' || $col['status'] !== 'active') {
            sendResponse(false, "College account {$user['unique_id']} is pending verification & approval. Please contact system administrator to approve your college account.", null, 403);
        }
        $profileName = $col['college_name'];
        $entityId = $col['id'];
        $staffId = $col['staff_id'];
    }
} else if ($user['role'] === 'trainer') {
    $tStmt = $db->prepare("SELECT id, full_name, college_id, staff_id FROM trainers WHERE user_id = ?");
    $tStmt->execute([$user['id']]);
    $trn = $tStmt->fetch();
    if ($trn) {
        $profileName = $trn['full_name'];
        $entityId = $trn['id'];
        $collegeId = $trn['college_id'];
        $staffId = $trn['staff_id'];
    }
} else if ($user['role'] === 'student') {
    $stStmt = $db->prepare("SELECT id, full_name, trainer_id, college_id, staff_id FROM students WHERE user_id = ?");
    $stStmt->execute([$user['id']]);
    $stu = $stStmt->fetch();
    if ($stu) {
        $profileName = $stu['full_name'];
        $entityId = $stu['id'];
        $collegeId = $stu['college_id'];
        $staffId = $stu['staff_id'];
    }
}

$tokenPayload = [
    'user_id' => $user['id'],
    'unique_id' => $user['unique_id'],
    'role' => $user['role'],
    'email' => $user['email'],
    'entity_id' => $entityId,
    'staff_id' => $staffId,
    'college_id' => $collegeId
];

$token = generateToken($tokenPayload);

logActivity($user['id'], $user['role'], 'User Login', "User {$user['unique_id']} ($profileName) logged in successfully.");

sendResponse(true, 'Login successful', [
    'token' => $token,
    'user' => [
        'id' => $user['id'],
        'unique_id' => $user['unique_id'],
        'full_name' => $profileName,
        'role' => $user['role'],
        'email' => $user['email'],
        'entity_id' => $entityId
    ]
]);
