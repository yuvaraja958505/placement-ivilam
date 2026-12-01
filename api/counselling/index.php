<?php
// Get Candidate Counselling Records API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = getAuthUser();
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

$counselling_id = $_GET['id'] ?? $_GET['counselling_id'] ?? null;

if ($counselling_id) {
    $stmt = $db->prepare("SELECT * FROM counselling_records WHERE id = ? OR counselling_id = ?");
    $stmt->execute([$counselling_id, $counselling_id]);
    $record = $stmt->fetch();

    if ($record) {
        $record['profile_data'] = json_decode($record['profile_data'] ?? '{}', true);
        $record['training_readiness'] = json_decode($record['training_readiness'] ?? '{}', true);
        $record['job_readiness'] = json_decode($record['job_readiness'] ?? '{}', true);

        // Fetch signature image
        $sigStmt = $db->prepare("SELECT file_path FROM kyc_records WHERE (user_id = ? OR user_id = ?) AND (document_name LIKE '%Signature%' OR doc_type_code = 'signature') ORDER BY id DESC LIMIT 1");
        $sigStmt->execute([$record['student_id'] ?? 0, $record['student_code'] ?? '']);
        $sigFile = $sigStmt->fetchColumn();
        $record['signature_image_url'] = $sigFile ? $sigFile : null;

        sendResponse(true, 'Counselling record details retrieved', $record);
    } else {
        sendResponse(false, 'Counselling record not found', null, 404);
    }
} else {
    $query = "SELECT DISTINCT cr.* FROM counselling_records cr LEFT JOIN students s ON (cr.student_id = s.id OR cr.student_id = s.user_id OR cr.student_code = s.student_id)";
    $where = [];
    $params = [];

    if ($authUser && $authUser['role'] === 'student') {
        $where[] = "(cr.student_id = :sid OR cr.student_code = :scode OR s.user_id = :sid)";
        $params[':sid'] = $authUser['user_id'];
        $params[':scode'] = $authUser['unique_id'];
    } else if ($authUser && $authUser['role'] === 'trainer') {
        $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
        $trnQ->execute([$authUser['user_id']]);
        $trainerId = $trnQ->fetchColumn();

        if ($trainerId) {
            $where[] = "s.trainer_id = :trainer_id";
            $params[':trainer_id'] = $trainerId;
        } else {
            $where[] = "1 = 0";
        }
    } else if ($authUser && $authUser['role'] === 'college') {
        $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
        $colQ->execute([$authUser['user_id']]);
        $collegeId = $colQ->fetchColumn();

        if ($collegeId) {
            $where[] = "s.college_id = :college_id";
            $params[':college_id'] = $collegeId;
        } else {
            $where[] = "1 = 0";
        }
    } else if ($authUser && $authUser['role'] === 'staff') {
        $stfQ = $db->prepare("SELECT id FROM staff WHERE user_id = ?");
        $stfQ->execute([$authUser['user_id']]);
        $staffId = $stfQ->fetchColumn();

        if ($staffId) {
            $where[] = "s.staff_id = :staff_id";
            $params[':staff_id'] = $staffId;
        } else {
            $where[] = "1 = 0";
        }
    }

    if (!empty($_GET['status'])) {
        $where[] = "cr.overall_status = :status";
        $params[':status'] = $_GET['status'];
    }

    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }

    $query .= " ORDER BY cr.id DESC LIMIT 200";

    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $records = $stmt->fetchAll();

    foreach ($records as &$rec) {
        $rec['profile_data'] = json_decode($rec['profile_data'] ?? '{}', true);
        $rec['training_readiness'] = json_decode($rec['training_readiness'] ?? '{}', true);
        $rec['job_readiness'] = json_decode($rec['job_readiness'] ?? '{}', true);
        $rec['trainer_status'] = $rec['trainer_status'] ?? 'pending';
        $rec['college_status'] = $rec['college_status'] ?? 'pending';
        $rec['overall_status'] = $rec['overall_status'] ?? 'pending_trainer';

        // Fetch signature image
        $sigStmt = $db->prepare("SELECT file_path FROM kyc_records WHERE (user_id = ? OR user_id = ?) AND (document_name LIKE '%Signature%' OR doc_type_code = 'signature') ORDER BY id DESC LIMIT 1");
        $sigStmt->execute([$rec['student_id'] ?? 0, $rec['student_code'] ?? '']);
        $sigFile = $sigStmt->fetchColumn();
        $rec['signature_image_url'] = $sigFile ? $sigFile : null;
    }

    sendResponse(true, 'Counselling records retrieved successfully', $records);
}
