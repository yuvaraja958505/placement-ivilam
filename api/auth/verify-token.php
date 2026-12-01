<?php
// Verify JWT Token & Return User Context
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth();

$db = Database::getConnection();
$stmt = $db->prepare("SELECT id, unique_id, username, role, email, phone, status FROM users WHERE id = ? LIMIT 1");
$stmt->execute([$authUser['user_id']]);
$user = $stmt->fetch();

if (!$user || $user['status'] !== 'active') {
    sendResponse(false, 'Account is invalid or inactive', null, 401);
}

$profileData = [];
if ($user['role'] === 'staff') {
    $sStmt = $db->prepare("SELECT * FROM staff WHERE user_id = ?");
    $sStmt->execute([$user['id']]);
    $profileData = $sStmt->fetch() ?: [];
} else if ($user['role'] === 'college') {
    $cStmt = $db->prepare("SELECT * FROM colleges WHERE user_id = ?");
    $cStmt->execute([$user['id']]);
    $profileData = $cStmt->fetch() ?: [];
} else if ($user['role'] === 'trainer') {
    $tStmt = $db->prepare("SELECT * FROM trainers WHERE user_id = ?");
    $tStmt->execute([$user['id']]);
    $profileData = $tStmt->fetch() ?: [];
} else if ($user['role'] === 'student') {
    $stStmt = $db->prepare("SELECT * FROM students WHERE user_id = ?");
    $stStmt->execute([$user['id']]);
    $profileData = $stStmt->fetch() ?: [];
}

sendResponse(true, 'Token verified', [
    'user' => [
        'id' => $user['id'],
        'unique_id' => $user['unique_id'],
        'username' => $user['username'],
        'full_name' => $profileData['full_name'] ?? $profileData['college_name'] ?? 'Administrator',
        'role' => $user['role'],
        'email' => $user['email'],
        'entity_id' => $profileData['id'] ?? null,
        'profile' => $profileData
    ]
]);
