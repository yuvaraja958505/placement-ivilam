<?php
// College Dashboard Metrics & Overview API
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['college', 'admin', 'staff']);

$db = Database::getConnection();

// Determine College ID
$collegeId = null;
if ($authUser['role'] === 'college') {
    $cStmt = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
    $cStmt->execute([$authUser['user_id']]);
    $collegeId = $cStmt->fetchColumn();
} else if (!empty($_GET['college_id'])) {
    $collegeId = (int)$_GET['college_id'];
} else {
    // If admin or staff and no college_id specified, pick the first college
    $collegeId = $db->query("SELECT id FROM colleges ORDER BY id ASC LIMIT 1")->fetchColumn();
}

if (!$collegeId) {
    sendResponse(false, 'College profile not found.', null, 404);
}

// Fetch College Details
$stmtCol = $db->prepare("SELECT c.*, st.full_name as assigned_staff_name, st.staff_id as assigned_staff_code, st.email as assigned_staff_email
                         FROM colleges c 
                         LEFT JOIN staff st ON c.staff_id = st.id 
                         WHERE c.id = ?");
$stmtCol->execute([$collegeId]);
$collegeInfo = $stmtCol->fetch();

if (!$collegeInfo) {
    sendResponse(false, 'College record not found.', null, 404);
}

// 1. Core Metrics
$stmtTrn = $db->prepare("SELECT COUNT(*) FROM trainers WHERE college_id = ?");
$stmtTrn->execute([$collegeId]);
$totalTrainers = (int)$stmtTrn->fetchColumn();

$stmtStu = $db->prepare("SELECT COUNT(*) FROM students WHERE college_id = ?");
$stmtStu->execute([$collegeId]);
$totalStudents = (int)$stmtStu->fetchColumn();

$stmtPlaced = $db->prepare("SELECT COUNT(*) FROM students WHERE college_id = ? AND placement_status = 'placed'");
$stmtPlaced->execute([$collegeId]);
$placedStudents = (int)$stmtPlaced->fetchColumn();

$stmtUnplaced = $db->prepare("SELECT COUNT(*) FROM students WHERE college_id = ? AND placement_status IN ('unplaced', 'eligible', 'in_process')");
$stmtUnplaced->execute([$collegeId]);
$unplacedStudents = (int)$stmtUnplaced->fetchColumn();

$stmtPendingKyc = $db->prepare("SELECT COUNT(*) FROM students WHERE college_id = ? AND kyc_status IN ('pending', 'under_review')");
$stmtPendingKyc->execute([$collegeId]);
$pendingKyc = (int)$stmtPendingKyc->fetchColumn();

$stmtVerifiedKyc = $db->prepare("SELECT COUNT(*) FROM students WHERE college_id = ? AND kyc_status = 'verified'");
$stmtVerifiedKyc->execute([$collegeId]);
$verifiedKyc = (int)$stmtVerifiedKyc->fetchColumn();

// 2. Department Breakdown
$stmtDept = $db->prepare("SELECT COALESCE(NULLIF(department, ''), 'General') as department_name, COUNT(*) as student_count 
                          FROM students WHERE college_id = ? GROUP BY department ORDER BY student_count DESC");
$stmtDept->execute([$collegeId]);
$deptBreakdown = $stmtDept->fetchAll();

// 3. Placement Status Breakdown
$stmtPlacement = $db->prepare("SELECT placement_status, COUNT(*) as count FROM students WHERE college_id = ? GROUP BY placement_status");
$stmtPlacement->execute([$collegeId]);
$placementBreakdown = $stmtPlacement->fetchAll();

// 4. Assigned Trainers List
$stmtTrainers = $db->prepare("SELECT t.id, t.trainer_id, t.full_name, t.specialization, t.mobile, t.email, t.kyc_status, t.status,
                               (SELECT COUNT(*) FROM students s WHERE s.trainer_id = t.id) as student_count
                               FROM trainers t WHERE t.college_id = ? ORDER BY t.id DESC LIMIT 6");
$stmtTrainers->execute([$collegeId]);
$trainersList = $stmtTrainers->fetchAll();

// 5. Recent Enrolled Students List
$stmtRecentStu = $db->prepare("SELECT id, student_id, full_name, department, course, year_of_study, placement_status, kyc_status, created_at 
                               FROM students WHERE college_id = ? ORDER BY id DESC LIMIT 6");
$stmtRecentStu->execute([$collegeId]);
$recentStudents = $stmtRecentStu->fetchAll();

// 6. Active Placement Drives
$stmtDrives = $db->query("SELECT * FROM placement_drives ORDER BY id DESC LIMIT 5");
$activeDrives = $stmtDrives->fetchAll();

sendResponse(true, 'College dashboard metrics retrieved successfully', [
    'college_info' => $collegeInfo,
    'metrics' => [
        'total_trainers' => $totalTrainers,
        'total_students' => $totalStudents,
        'placed_students' => $placedStudents,
        'unplaced_students' => $unplacedStudents,
        'pending_kyc' => $pendingKyc,
        'verified_kyc' => $verifiedKyc
    ],
    'department_breakdown' => $deptBreakdown,
    'placement_breakdown' => $placementBreakdown,
    'trainers' => $trainersList,
    'recent_students' => $recentStudents,
    'active_drives' => $activeDrives
]);
