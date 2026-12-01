<?php
// Trainer Dashboard Metrics & Overview API
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['trainer', 'admin', 'staff', 'college']);

$db = Database::getConnection();

// Determine Trainer ID
$trainerId = null;
if ($authUser['role'] === 'trainer') {
    $tStmt = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
    $tStmt->execute([$authUser['user_id']]);
    $trainerId = $tStmt->fetchColumn();
} else if (!empty($_GET['trainer_id'])) {
    $trainerId = (int)$_GET['trainer_id'];
} else {
    // If admin, staff, college and no trainer_id specified, pick first trainer
    $trainerId = $db->query("SELECT id FROM trainers ORDER BY id ASC LIMIT 1")->fetchColumn();
}

if (!$trainerId) {
    sendResponse(false, 'Trainer profile not found.', null, 404);
}

// Fetch Trainer Details
$stmtTrn = $db->prepare("SELECT t.*, c.college_name, c.college_id as college_code, st.full_name as assigned_staff_name
                         FROM trainers t 
                         LEFT JOIN colleges c ON t.college_id = c.id 
                         LEFT JOIN staff st ON t.staff_id = st.id 
                         WHERE t.id = ?");
$stmtTrn->execute([$trainerId]);
$trainerInfo = $stmtTrn->fetch();

if (!$trainerInfo) {
    sendResponse(false, 'Trainer record not found.', null, 404);
}

// 1. Core Metrics
$stmtStu = $db->prepare("SELECT COUNT(*) FROM students WHERE trainer_id = ?");
$stmtStu->execute([$trainerId]);
$totalStudents = (int)$stmtStu->fetchColumn();

$stmtPlaced = $db->prepare("SELECT COUNT(*) FROM students WHERE trainer_id = ? AND placement_status = 'placed'");
$stmtPlaced->execute([$trainerId]);
$placedStudents = (int)$stmtPlaced->fetchColumn();

$stmtUnplaced = $db->prepare("SELECT COUNT(*) FROM students WHERE trainer_id = ? AND placement_status IN ('unplaced', 'eligible', 'in_process')");
$stmtUnplaced->execute([$trainerId]);
$unplacedStudents = (int)$stmtUnplaced->fetchColumn();

$stmtPendingKyc = $db->prepare("SELECT COUNT(*) FROM students WHERE trainer_id = ? AND kyc_status IN ('pending', 'under_review')");
$stmtPendingKyc->execute([$trainerId]);
$pendingKyc = (int)$stmtPendingKyc->fetchColumn();

$stmtVerifiedKyc = $db->prepare("SELECT COUNT(*) FROM students WHERE trainer_id = ? AND kyc_status = 'verified'");
$stmtVerifiedKyc->execute([$trainerId]);
$verifiedKyc = (int)$stmtVerifiedKyc->fetchColumn();

// Feedbacks count
$stmtFeedbacks = $db->prepare("SELECT COUNT(*) FROM student_feedbacks sf JOIN students s ON (sf.student_id = s.id OR sf.student_id = s.user_id OR sf.student_code = s.student_id) WHERE s.trainer_id = ?");
$stmtFeedbacks->execute([$trainerId]);
$totalFeedbacks = (int)$stmtFeedbacks->fetchColumn();

// Counselling count
$stmtCounselling = $db->prepare("SELECT COUNT(*) FROM counselling_records cr JOIN students s ON (cr.student_id = s.id OR cr.student_id = s.user_id OR cr.student_code = s.student_id) WHERE s.trainer_id = ?");
$stmtCounselling->execute([$trainerId]);
$totalCounselling = (int)$stmtCounselling->fetchColumn();

// 2. Department Breakdown
$stmtDept = $db->prepare("SELECT COALESCE(NULLIF(department, ''), 'General') as department_name, COUNT(*) as student_count 
                          FROM students WHERE trainer_id = ? GROUP BY department ORDER BY student_count DESC");
$stmtDept->execute([$trainerId]);
$deptBreakdown = $stmtDept->fetchAll();

// 3. Recent Students List
$stmtRecentStu = $db->prepare("SELECT s.id, s.student_id, s.full_name, s.department, s.course, s.year_of_study, s.placement_status, s.kyc_status, s.created_at, c.college_name 
                               FROM students s LEFT JOIN colleges c ON s.college_id = c.id WHERE s.trainer_id = ? ORDER BY s.id DESC LIMIT 8");
$stmtRecentStu->execute([$trainerId]);
$recentStudents = $stmtRecentStu->fetchAll();

// 4. Recent Counselling Forms
$stmtRecentCounselling = $db->prepare("SELECT cr.*, s.full_name as candidate_name, s.student_id as student_code FROM counselling_records cr JOIN students s ON (cr.student_id = s.id OR cr.student_id = s.user_id OR cr.student_code = s.student_id) WHERE s.trainer_id = ? ORDER BY cr.id DESC LIMIT 5");
$stmtRecentCounselling->execute([$trainerId]);
$recentCounselling = $stmtRecentCounselling->fetchAll();

// 5. Active Placement Drives
$stmtDrives = $db->query("SELECT * FROM placement_drives ORDER BY id DESC LIMIT 5");
$activeDrives = $stmtDrives->fetchAll();

sendResponse(true, 'Trainer dashboard metrics retrieved successfully', [
    'trainer_info' => $trainerInfo,
    'metrics' => [
        'total_students' => $totalStudents,
        'placed_students' => $placedStudents,
        'unplaced_students' => $unplacedStudents,
        'pending_kyc' => $pendingKyc,
        'verified_kyc' => $verifiedKyc,
        'total_feedbacks' => $totalFeedbacks,
        'total_counselling' => $totalCounselling,
        'total_drives' => count($activeDrives)
    ],
    'department_breakdown' => $deptBreakdown,
    'recent_students' => $recentStudents,
    'recent_counselling' => $recentCounselling,
    'active_drives' => $activeDrives
]);
