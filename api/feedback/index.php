<?php
// Get Candidate Feedbacks API Endpoint (Scoped for Admin, Staff, College, Trainer, Student)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = getAuthUser();
$db = Database::getConnection();

// Auto-ensure required columns exist in live database
try {
    $colsToEnsure = [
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
        $checkCol = $db->query("SHOW COLUMNS FROM student_feedbacks LIKE '$colName'")->fetch();
        if (!$checkCol) {
            $db->exec("ALTER TABLE student_feedbacks ADD COLUMN $colName $colDef");
        }
    }
} catch (Exception $ex) {}

// Check if specific feedback ID is requested
$feedback_id = $_GET['id'] ?? $_GET['feedback_id'] ?? null;

if ($feedback_id) {
    $stmt = $db->prepare("SELECT * FROM student_feedbacks WHERE id = ? OR feedback_id = ?");
    $stmt->execute([$feedback_id, $feedback_id]);
    $feedback = $stmt->fetch();

    if ($feedback) {
        $feedback['content_feedback'] = json_decode($feedback['content_feedback'] ?? '[]', true);
        $feedback['trainer_feedback'] = json_decode($feedback['trainer_feedback'] ?? '[]', true);
        sendResponse(true, 'Feedback details retrieved', $feedback);
    } else {
        sendResponse(false, 'Feedback record not found', null, 404);
    }
} else {
    $query = "SELECT DISTINCT sf.* FROM student_feedbacks sf LEFT JOIN students s ON (sf.student_id = s.id OR sf.student_id = s.user_id OR sf.student_code = s.student_id)";
    $where = [];
    $params = [];

    // Role-based scoping
    if ($authUser && $authUser['role'] === 'student') {
        $where[] = "(sf.student_id = :sid OR sf.student_code = :scode OR s.user_id = :sid)";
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
        $where[] = "sf.overall_status = :status";
        $params[':status'] = $_GET['status'];
    }

    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }

    $query .= " ORDER BY sf.id DESC LIMIT 200";

    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $feedbacks = $stmt->fetchAll();

    foreach ($feedbacks as &$fb) {
        $fb['content_feedback'] = json_decode($fb['content_feedback'] ?? '[]', true);
        $fb['trainer_feedback'] = json_decode($fb['trainer_feedback'] ?? '[]', true);
        $fb['trainer_status'] = $fb['trainer_status'] ?? 'pending';
        $fb['college_status'] = $fb['college_status'] ?? 'pending';
        $fb['overall_status'] = $fb['overall_status'] ?? 'pending_trainer';

        // Fetch student's KYC digital signature image if uploaded
        $sigStmt = $db->prepare("SELECT file_path FROM kyc_records WHERE (user_id = ? OR user_id = ?) AND (document_name LIKE '%Signature%' OR doc_type_code = 'signature') ORDER BY id DESC LIMIT 1");
        $sigStmt->execute([$fb['student_id'] ?? 0, $fb['student_code'] ?? '']);
        $sigFile = $sigStmt->fetchColumn();
        $fb['signature_image_url'] = $sigFile ? $sigFile : null;
    }

    sendResponse(true, 'Feedbacks retrieved successfully', $feedbacks);
}
