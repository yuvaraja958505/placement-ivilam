<?php
// Secure Document Upload Endpoint for KYC
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

if (!isset($_FILES['document_file']) || $_FILES['document_file']['error'] !== UPLOAD_ERR_OK) {
    sendResponse(false, 'No valid file uploaded.');
}

$file = $_FILES['document_file'];
$docTypeCode = trim($_POST['doc_type_code'] ?? 'gov_id');
$documentName = trim($_POST['document_name'] ?? 'Government ID Proof');
$docNumber = trim($_POST['doc_number'] ?? '');

$allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
$allowedExts = ['pdf', 'jpg', 'jpeg', 'png'];

$fileExt = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($fileExt, $allowedExts) || !in_array($mimeType, $allowedTypes)) {
    sendResponse(false, 'Invalid file type. Only PDF, JPG, and PNG files are allowed.');
}

if ($file['size'] > 5 * 1024 * 1024) { // 5MB limit
    sendResponse(false, 'File size exceeds 5MB limit.');
}

$uploadDir = __DIR__ . '/../uploads/kyc/';
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$newFileName = 'KYC_' . $authUser['unique_id'] . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $fileExt;
$targetPath = $uploadDir . $newFileName;
$relativePath = '/api/uploads/kyc/' . $newFileName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    sendResponse(false, 'Failed to save uploaded file.');
}

$db = Database::getConnection();

$targetUserId = !empty($_POST['target_user_id']) ? (int)$_POST['target_user_id'] : $authUser['user_id'];
$targetRole = $authUser['role'];
$targetUniqueId = $authUser['unique_id'];

if ($targetUserId !== $authUser['user_id']) {
    $uStmt = $db->prepare("SELECT id, unique_id, role FROM users WHERE id = ?");
    $uStmt->execute([$targetUserId]);
    $tUser = $uStmt->fetch();
    if ($tUser) {
        $targetUserId = $tUser['id'];
        $targetRole = $tUser['role'];
        $targetUniqueId = $tUser['unique_id'];
    }
}

$kycId = generateUniqueId('KYC', 'kyc_records', 'kyc_id');

$stmt = $db->prepare("INSERT INTO kyc_records (kyc_id, user_id, role, doc_type_code, document_name, file_path, original_filename, doc_number, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
$stmt->execute([
    $kycId, $targetUserId, $targetRole, $docTypeCode, $documentName,
    $relativePath, $file['name'], $docNumber
]);

if ($targetRole === 'student') {
    $db->prepare("UPDATE students SET kyc_status = 'pending' WHERE user_id = ?")->execute([$targetUserId]);
} else if ($targetRole === 'college') {
    $db->prepare("UPDATE colleges SET kyc_status = 'pending' WHERE user_id = ?")->execute([$targetUserId]);
} else if ($targetRole === 'trainer') {
    $db->prepare("UPDATE trainers SET kyc_status = 'pending' WHERE user_id = ?")->execute([$targetUserId]);
}

logActivity($authUser['user_id'], $authUser['role'], 'KYC Uploaded', "Uploaded document $documentName ($kycId).");

sendResponse(true, 'KYC document uploaded successfully and submitted for review.', [
    'kyc_id' => $kycId,
    'file_path' => $relativePath,
    'status' => 'pending'
]);
