<?php
// Profile Image Upload API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

if (!isset($_FILES['profile_image']) || $_FILES['profile_image']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(false, 'No valid image file uploaded.');
}

$file = $_FILES['profile_image'];
$allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
$allowedExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

$fileExt = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($fileExt, $allowedExts) || !in_array($mimeType, $allowedTypes)) {
    sendResponse(false, 'Invalid image file type. Only JPG, PNG, GIF, and WEBP images are allowed.');
}

if ($file['size'] > 5 * 1024 * 1024) { // 5MB limit
    sendResponse(false, 'Image size exceeds 5MB limit.');
}

$uploadDir = __DIR__ . '/../uploads/profile_images/';
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$newFileName = 'PROFILE_' . $authUser['unique_id'] . '_' . time() . '.' . $fileExt;
$targetPath = $uploadDir . $newFileName;
$relativePath = '/api/uploads/profile_images/' . $newFileName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    sendResponse(false, 'Failed to save uploaded image.');
}

$db = Database::getConnection();

// Auto-ensure profile_image column exists in tables
try { $db->exec("ALTER TABLE users ADD COLUMN `profile_image` VARCHAR(255) NULL"); } catch (Exception $e) {}
try { $db->exec("ALTER TABLE students ADD COLUMN `profile_image` VARCHAR(255) NULL"); } catch (Exception $e) {}
try { $db->exec("ALTER TABLE trainers ADD COLUMN `profile_image` VARCHAR(255) NULL"); } catch (Exception $e) {}

// Update user & role-specific tables
$db->prepare("UPDATE users SET profile_image = ? WHERE id = ?")->execute([$relativePath, $authUser['user_id']]);

if ($authUser['role'] === 'student') {
    $db->prepare("UPDATE students SET profile_image = ? WHERE user_id = ?")->execute([$relativePath, $authUser['user_id']]);
} else if ($authUser['role'] === 'trainer') {
    $db->prepare("UPDATE trainers SET profile_image = ? WHERE user_id = ?")->execute([$relativePath, $authUser['user_id']]);
}

logActivity($authUser['user_id'], $authUser['role'], 'Profile Image Updated', "Uploaded new profile image.");

sendResponse(true, 'Profile image updated successfully!', [
    'file_path' => $relativePath
]);
