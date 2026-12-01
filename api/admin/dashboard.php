<?php
// Admin Dashboard Overview Metrics API
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer']);

if ($authUser['role'] === 'trainer') {
    require __DIR__ . '/../trainer/dashboard.php';
    exit;
}

$db = Database::getConnection();

// Core Counts
$totalStaff = $db->query("SELECT COUNT(*) FROM staff WHERE status = 'active'")->fetchColumn();
$totalColleges = $db->query("SELECT COUNT(*) FROM colleges WHERE status = 'active'")->fetchColumn();
$totalTrainers = $db->query("SELECT COUNT(*) FROM trainers WHERE status = 'active'")->fetchColumn();
$totalStudents = $db->query("SELECT COUNT(*) FROM students WHERE status = 'active'")->fetchColumn();
$totalCareers = $db->query("SELECT COUNT(*) FROM careers WHERE status = 'active'")->fetchColumn();
$totalDrives = $db->query("SELECT COUNT(*) FROM placement_drives")->fetchColumn();

// Placement & KYC breakdowns
$placedStudents = $db->query("SELECT COUNT(*) FROM students WHERE placement_status = 'placed'")->fetchColumn();
$unplacedStudents = $db->query("SELECT COUNT(*) FROM students WHERE placement_status IN ('unplaced', 'eligible', 'in_process')")->fetchColumn();
$pendingKyc = $db->query("SELECT COUNT(*) FROM students WHERE kyc_status IN ('pending', 'under_review')")->fetchColumn();
$verifiedKyc = $db->query("SELECT COUNT(*) FROM students WHERE kyc_status = 'verified'")->fetchColumn();

// Chart 1: Students by College
$studentsByCollege = $db->query("SELECT c.college_name, COUNT(s.id) as student_count FROM colleges c LEFT JOIN students s ON c.id = s.college_id GROUP BY c.id ORDER BY student_count DESC LIMIT 10")->fetchAll();

// Chart 2: Students by Placement Status
$placementBreakdown = $db->query("SELECT placement_status, COUNT(*) as count FROM students GROUP BY placement_status")->fetchAll();

// Chart 3: Staff-wise College Distribution
$staffColleges = $db->query("SELECT st.full_name as staff_name, COUNT(c.id) as college_count FROM staff st LEFT JOIN colleges c ON st.id = c.staff_id GROUP BY st.id")->fetchAll();

// Recent Activity Logs
$recentActivities = $db->query("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8")->fetchAll();

sendResponse(true, 'Admin dashboard metrics retrieved', [
    'metrics' => [
        'total_staff' => (int)$totalStaff,
        'total_colleges' => (int)$totalColleges,
        'total_trainers' => (int)$totalTrainers,
        'total_students' => (int)$totalStudents,
        'total_careers' => (int)$totalCareers,
        'total_drives' => (int)$totalDrives,
        'placed_students' => (int)$placedStudents,
        'unplaced_students' => (int)$unplacedStudents,
        'pending_kyc' => (int)$pendingKyc,
        'verified_kyc' => (int)$verifiedKyc
    ],
    'charts' => [
        'students_by_college' => $studentsByCollege,
        'placement_breakdown' => $placementBreakdown,
        'staff_colleges' => $staffColleges
    ],
    'recent_activities' => $recentActivities
]);
