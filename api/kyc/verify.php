<?php
// KYC Verification & Rejection API Endpoint (Admin & Staff)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff']);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$input = getJsonInput();
$kycId = $input['kyc_id'] ?? 0;
$userId = $input['user_id'] ?? 0;
$action = $input['action'] ?? 'verify'; // verify, reject, verify_profile, reject_profile
$rejectionReason = trim($input['rejection_reason'] ?? '');

$db = Database::getConnection();

if ($action === 'verify_profile') {
    if (!$userId) {
        sendResponse(false, 'User ID required for profile verification.');
    }
    
    $db->prepare("UPDATE kyc_records SET status = 'verified', rejection_reason = NULL, reviewed_by = ?, reviewed_at = NOW() WHERE user_id = ?")->execute([$authUser['user_id'], $userId]);
    
    $db->prepare("UPDATE students SET kyc_status = 'verified' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    $db->prepare("UPDATE trainers SET kyc_status = 'verified' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    $db->prepare("UPDATE colleges SET kyc_status = 'verified', status = 'active' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    $db->prepare("UPDATE users SET status = 'active' WHERE id = ?")->execute([$userId]);
    
    logActivity($authUser['user_id'], $authUser['role'], 'Profile KYC Verified', "Verified profile KYC for user ID $userId.");
    sendResponse(true, "Profile KYC verified and approved successfully!");
}

if ($action === 'reject_profile') {
    if (!$userId) {
        sendResponse(false, 'User ID required for profile rejection.');
    }
    if (empty($rejectionReason)) {
        sendResponse(false, 'Rejection reason is required.');
    }
    
    $db->prepare("UPDATE kyc_records SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewed_at = NOW() WHERE user_id = ?")->execute([$rejectionReason, $authUser['user_id'], $userId]);
    
    $db->prepare("UPDATE students SET kyc_status = 'rejected' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    $db->prepare("UPDATE trainers SET kyc_status = 'rejected' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    $db->prepare("UPDATE colleges SET kyc_status = 'rejected' WHERE user_id = ? OR id = ?")->execute([$userId, $userId]);
    
    logActivity($authUser['user_id'], $authUser['role'], 'Profile KYC Rejected', "Rejected profile KYC for user ID $userId. Reason: $rejectionReason");
    sendResponse(true, "Profile KYC rejected with feedback.");
}

// Single record verification
$stmt = $db->prepare("SELECT * FROM kyc_records WHERE id = ? OR kyc_id = ? LIMIT 1");
$stmt->execute([$kycId, $kycId]);
$record = $stmt->fetch();

if (!$record) {
    sendResponse(false, 'KYC Record not found.', null, 404);
}

if ($action === 'verify') {
    $db->prepare("UPDATE kyc_records SET status = 'verified', rejection_reason = NULL, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?")->execute([$authUser['user_id'], $record['id']]);
    
    // Check if ALL documents of this user are now verified
    $remCount = $db->prepare("SELECT COUNT(*) FROM kyc_records WHERE user_id = ? AND status != 'verified'");
    $remCount->execute([$record['user_id']]);
    $unverifiedCount = (int)$remCount->fetchColumn();

    if ($unverifiedCount === 0) {
        if ($record['role'] === 'student') {
            $db->prepare("UPDATE students SET kyc_status = 'verified' WHERE user_id = ?")->execute([$record['user_id']]);
        } else if ($record['role'] === 'trainer') {
            $db->prepare("UPDATE trainers SET kyc_status = 'verified' WHERE user_id = ?")->execute([$record['user_id']]);
        } else if ($record['role'] === 'college') {
            $db->prepare("UPDATE colleges SET kyc_status = 'verified', status = 'active' WHERE user_id = ?")->execute([$record['user_id']]);
            $db->prepare("UPDATE users SET status = 'active' WHERE id = ?")->execute([$record['user_id']]);
        }
    }
    
    logActivity($authUser['user_id'], $authUser['role'], 'KYC Verified', "Verified KYC record {$record['kyc_id']}.");
    sendResponse(true, "KYC Document {$record['kyc_id']} verified successfully.");
}

if ($action === 'reject') {
    if (empty($rejectionReason)) {
        sendResponse(false, 'Rejection reason is required.');
    }
    
    $db->prepare("UPDATE kyc_records SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?")->execute([$rejectionReason, $authUser['user_id'], $record['id']]);
    
    if ($record['role'] === 'student') {
        $db->prepare("UPDATE students SET kyc_status = 'rejected' WHERE user_id = ?")->execute([$record['user_id']]);
    } else if ($record['role'] === 'trainer') {
        $db->prepare("UPDATE trainers SET kyc_status = 'rejected' WHERE user_id = ?")->execute([$record['user_id']]);
    } else if ($record['role'] === 'college') {
        $db->prepare("UPDATE colleges SET kyc_status = 'rejected' WHERE user_id = ?")->execute([$record['user_id']]);
    }
    
    logActivity($authUser['user_id'], $authUser['role'], 'KYC Rejected', "Rejected KYC record {$record['kyc_id']}. Reason: $rejectionReason");
    sendResponse(true, "KYC Document {$record['kyc_id']} rejected with feedback.");
}
