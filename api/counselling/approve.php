<?php
// Counselling Approval API Endpoint (Trainer, College, Admin)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer']);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$input = getJsonInput();
$id = $input['id'] ?? $input['counselling_id'] ?? 0;
$action = $input['action'] ?? 'trainer_approve'; // trainer_approve, trainer_reject, college_approve, college_reject, admin_approve, admin_reject
$rejectionReason = trim($input['rejection_reason'] ?? '');

$db = Database::getConnection();

// Ensure approval columns exist in live database
try {
    $colsToEnsure = [
        'signature_status' => "VARCHAR(100) DEFAULT 'Pre-signed via KYC'",
        'trainer_status' => "VARCHAR(50) DEFAULT 'pending'",
        'trainer_approved_by' => "VARCHAR(100) NULL",
        'trainer_approved_at' => "DATETIME NULL",
        'trainer_rejection_reason' => "TEXT NULL",
        'college_status' => "VARCHAR(50) DEFAULT 'pending'",
        'college_approved_by' => "VARCHAR(100) NULL",
        'college_approved_at' => "DATETIME NULL",
        'college_rejection_reason' => "TEXT NULL",
        'overall_status' => "VARCHAR(50) DEFAULT 'pending_trainer'"
    ];
    foreach ($colsToEnsure as $colName => $colDef) {
        $checkCol = $db->query("SHOW COLUMNS FROM counselling_records LIKE '$colName'")->fetch();
        if (!$checkCol) {
            $db->exec("ALTER TABLE counselling_records ADD COLUMN $colName $colDef");
        }
    }
} catch (Exception $ex) {}

// Fetch counselling record
$stmt = $db->prepare("SELECT * FROM counselling_records WHERE id = ? OR counselling_id = ? LIMIT 1");
$stmt->execute([$id, $id]);
$record = $stmt->fetch();

if (!$record) {
    sendResponse(false, 'Counselling record not found.', null, 404);
}

$approverName = $authUser['unique_id'];

// 1. TRAINER APPROVAL / REJECTION (STAGE 1)
if ($action === 'trainer_approve' || $action === 'trainer_reject') {
    if (!in_array($authUser['role'], ['trainer', 'admin', 'staff'])) {
        sendResponse(false, 'Only assigned Trainers or Admins can perform Trainer Approval.', null, 403);
    }

    if ($action === 'trainer_approve') {
        $db->prepare("UPDATE counselling_records SET 
            trainer_status = 'approved',
            trainer_approved_by = ?,
            trainer_approved_at = NOW(),
            trainer_rejection_reason = NULL,
            overall_status = 'pending_college'
            WHERE id = ?")->execute([$approverName, $record['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'Trainer Approved Counselling', "Trainer $approverName approved counselling record {$record['counselling_id']}. Moved to College Approval.");
        sendResponse(true, "Stage 1 (Trainer Approval) successful! Counselling record {$record['counselling_id']} is now pending College Approval.");
    } else {
        if (empty($rejectionReason)) {
            sendResponse(false, 'Rejection reason is required for Trainer rejection.');
        }
        $db->prepare("UPDATE counselling_records SET 
            trainer_status = 'rejected',
            trainer_approved_by = ?,
            trainer_approved_at = NOW(),
            trainer_rejection_reason = ?,
            overall_status = 'rejected_by_trainer'
            WHERE id = ?")->execute([$approverName, $rejectionReason, $record['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'Trainer Rejected Counselling', "Trainer $approverName rejected counselling record {$record['counselling_id']}. Reason: $rejectionReason");
        sendResponse(true, "Counselling record {$record['counselling_id']} rejected by Trainer.");
    }
}

// 2. COLLEGE APPROVAL / REJECTION (STAGE 2)
if ($action === 'college_approve' || $action === 'college_reject') {
    if (!in_array($authUser['role'], ['college', 'admin', 'staff'])) {
        sendResponse(false, 'Only College Admins or System Admins can perform College Approval.', null, 403);
    }

    if ($record['trainer_status'] !== 'approved' && !in_array($authUser['role'], ['admin', 'staff'])) {
        sendResponse(false, 'Cannot approve counselling at College stage until Trainer has approved (Stage 1).', null, 400);
    }

    if ($action === 'college_approve') {
        $db->prepare("UPDATE counselling_records SET 
            college_status = 'approved',
            college_approved_by = ?,
            college_approved_at = NOW(),
            college_rejection_reason = NULL,
            overall_status = 'approved'
            WHERE id = ?")->execute([$approverName, $record['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'College Approved Counselling', "College $approverName approved counselling record {$record['counselling_id']}. Fully approved.");
        sendResponse(true, "Stage 2 (College Approval) successful! Counselling record {$record['counselling_id']} is now Fully Approved!");
    } else {
        if (empty($rejectionReason)) {
            sendResponse(false, 'Rejection reason is required for College rejection.');
        }
        $db->prepare("UPDATE counselling_records SET 
            college_status = 'rejected',
            college_approved_by = ?,
            college_approved_at = NOW(),
            college_rejection_reason = ?,
            overall_status = 'rejected_by_college'
            WHERE id = ?")->execute([$approverName, $rejectionReason, $record['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'College Rejected Counselling', "College $approverName rejected counselling record {$record['counselling_id']}. Reason: $rejectionReason");
        sendResponse(true, "Counselling record {$record['counselling_id']} rejected by College.");
    }
}

// 3. ADMIN DIRECT OVERRIDE
if ($action === 'admin_approve' || $action === 'admin_reject') {
    if (!in_array($authUser['role'], ['admin', 'staff'])) {
        sendResponse(false, 'Only System Admin can execute direct override.', null, 403);
    }

    if ($action === 'admin_approve') {
        $db->prepare("UPDATE counselling_records SET 
            trainer_status = 'approved',
            trainer_approved_by = COALESCE(trainer_approved_by, ?),
            trainer_approved_at = COALESCE(trainer_approved_at, NOW()),
            college_status = 'approved',
            college_approved_by = ?,
            college_approved_at = NOW(),
            overall_status = 'approved'
            WHERE id = ?")->execute([$approverName, $approverName, $record['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'Admin Override Counselling Approved', "Admin $approverName approved counselling record {$record['counselling_id']}.");
        sendResponse(true, "Counselling record {$record['counselling_id']} fully approved by Admin.");
    } else {
        if (empty($rejectionReason)) {
            sendResponse(false, 'Rejection reason is required.');
        }
        $db->prepare("UPDATE counselling_records SET 
            college_status = 'rejected',
            college_rejection_reason = ?,
            overall_status = 'rejected_by_admin'
            WHERE id = ?")->execute([$rejectionReason, $feedback['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'Admin Rejected Counselling', "Admin $approverName rejected counselling record {$record['counselling_id']}.");
        sendResponse(true, "Counselling record {$record['counselling_id']} rejected by Admin.");
    }
}
