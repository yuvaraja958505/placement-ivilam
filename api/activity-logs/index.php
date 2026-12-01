<?php
// Activity Logs API Endpoint (Scoped for Admin, Staff, College, Trainer)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer']);

$db = Database::getConnection();

$where = [];
$params = [];

if ($authUser['role'] === 'trainer') {
    // Find assigned students' user IDs
    $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
    $trnQ->execute([$authUser['user_id']]);
    $trainerId = $trnQ->fetchColumn();

    if ($trainerId) {
        $stUserStmt = $db->prepare("SELECT user_id FROM students WHERE trainer_id = ?");
        $stUserStmt->execute([$trainerId]);
        $studentUserIds = $stUserStmt->fetchAll(PDO::FETCH_COLUMN);

        $allowedUserIds = array_merge([$authUser['user_id']], $studentUserIds);

        if (!empty($allowedUserIds)) {
            $inClause = implode(',', array_fill(0, count($allowedUserIds), '?'));
            $where[] = "a.user_id IN ($inClause)";
            $params = $allowedUserIds;
        } else {
            $where[] = "a.user_id = ?";
            $params = [$authUser['user_id']];
        }
    } else {
        $where[] = "a.user_id = ?";
        $params = [$authUser['user_id']];
    }
} else if ($authUser['role'] === 'college') {
    $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
    $colQ->execute([$authUser['user_id']]);
    $collegeId = $colQ->fetchColumn();

    if ($collegeId) {
        $stUserStmt = $db->prepare("SELECT user_id FROM students WHERE college_id = ?");
        $stUserStmt->execute([$collegeId]);
        $studentUserIds = $stUserStmt->fetchAll(PDO::FETCH_COLUMN);
        $allowedUserIds = array_merge([$authUser['user_id']], $studentUserIds);
        $inClause = implode(',', array_fill(0, count($allowedUserIds), '?'));
        $where[] = "a.user_id IN ($inClause)";
        $params = $allowedUserIds;
    }
} else if ($authUser['role'] === 'staff') {
    $stfQ = $db->prepare("SELECT id FROM staff WHERE user_id = ?");
    $stfQ->execute([$authUser['user_id']]);
    $staffId = $stfQ->fetchColumn();

    if ($staffId) {
        $stUserStmt = $db->prepare("SELECT user_id FROM students WHERE staff_id = ?");
        $stUserStmt->execute([$staffId]);
        $studentUserIds = $stUserStmt->fetchAll(PDO::FETCH_COLUMN);
        $allowedUserIds = array_merge([$authUser['user_id']], $studentUserIds);
        $inClause = implode(',', array_fill(0, count($allowedUserIds), '?'));
        $where[] = "a.user_id IN ($inClause)";
        $params = $allowedUserIds;
    }
}

$query = "SELECT a.*, u.unique_id, u.email FROM activity_logs a LEFT JOIN users u ON a.user_id = u.id";
if (!empty($where)) {
    $query .= " WHERE " . implode(" AND ", $where);
}
$query .= " ORDER BY a.id DESC LIMIT 200";

$stmt = $db->prepare($query);
$stmt->execute($params);
$logs = $stmt->fetchAll();

sendResponse(true, 'Activity logs retrieved', $logs);
