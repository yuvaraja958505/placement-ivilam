<?php
// Change Password API Endpoint for Authenticated Users
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);
$input = getJsonInput();

$currentPassword = trim($input['current_password'] ?? '');
$newPassword = trim($input['new_password'] ?? '');
$confirmPassword = trim($input['confirm_password'] ?? '');

if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
    sendResponse(false, 'All password fields (Current, New, and Confirm Password) are required.');
}

if ($newPassword !== $confirmPassword) {
    sendResponse(false, 'New Password and Confirm Password do not match.');
}

if (strlen($newPassword) < 6) {
    sendResponse(false, 'New password must be at least 6 characters long.');
}

$db = Database::getConnection();

// Fetch current user details
$stmt = $db->prepare("SELECT * FROM users WHERE id = ? LIMIT 1");
$stmt->execute([$authUser['user_id']]);
$user = $stmt->fetch();

if (!$user) {
    sendResponse(false, 'User account not found.', null, 404);
}

// Verify current password
if (!password_verify($currentPassword, $user['password_hash'])) {
    sendResponse(false, 'Current password is incorrect. Please try again.', null, 400);
}

// Hash and update new password
$newHash = password_hash($newPassword, PASSWORD_BCRYPT);
$upStmt = $db->prepare("UPDATE users SET password_hash = ?, plain_password = ? WHERE id = ?");
$upStmt->execute([$newHash, $newPassword, $user['id']]);

if ($user['role'] === 'trainer') {
    try {
        $db->prepare("UPDATE trainers SET plain_password = ? WHERE user_id = ? OR trainer_id = ?")->execute([$newPassword, $user['id'], $user['unique_id']]);
    } catch (Exception $e) {}
} else if ($user['role'] === 'student') {
    try {
        $db->prepare("UPDATE students SET plain_password = ? WHERE user_id = ? OR student_id = ?")->execute([$newPassword, $user['id'], $user['unique_id']]);
    } catch (Exception $e) {}
}

logActivity($user['id'], $user['role'], 'Password Changed', "User {$user['unique_id']} updated their password.");

sendResponse(true, 'Password updated successfully!');
