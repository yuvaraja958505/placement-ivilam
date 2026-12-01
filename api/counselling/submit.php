<?php
// Submit Candidate Counselling Form API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Method not allowed', null, 405);
}

$authUser = getAuthUser();
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    sendResponse(false, 'Invalid payload');
}

$db = Database::getConnection();

$candidate_name = $input['candidate_name'] ?? 'Vinoth Kumar';
$student_id = $input['student_id'] ?? null;
$student_code = $input['student_code'] ?? ($authUser['unique_id'] ?? 'STU-00001');

if ($authUser && $authUser['role'] === 'student') {
    $stQ = $db->prepare("SELECT s.id, s.student_id, s.full_name FROM students s WHERE s.user_id = ?");
    $stQ->execute([$authUser['user_id']]);
    $stData = $stQ->fetch();

    if ($stData) {
        $student_id = $stData['id'];
        $student_code = $stData['student_id'];
        if (empty($input['candidate_name']) || $input['candidate_name'] === 'Vinoth Kumar') {
            $candidate_name = $stData['full_name'];
        }
    }
}

$profile_data = json_encode($input['profile_data'] ?? []);
$training_readiness = json_encode($input['training_readiness'] ?? []);
$job_readiness = json_encode($input['job_readiness'] ?? []);
$summary_remarks = $input['summary_remarks'] ?? '';
$counselor_recommendation = $input['counselor_recommendation'] ?? 'Recommended for Placement Training';

$counselling_id = 'CNS-' . date('Ymd') . '-' . rand(1000, 9999);

try {
    $stmt = $db->prepare("INSERT INTO counselling_records (
        counselling_id, student_id, student_code, candidate_name,
        profile_data, training_readiness, job_readiness, summary_remarks, counselor_recommendation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");

    $stmt->execute([
        $counselling_id,
        $student_id,
        $student_code,
        $candidate_name,
        $profile_data,
        $training_readiness,
        $job_readiness,
        $summary_remarks,
        $counselor_recommendation
    ]);

    // Log Activity
    try {
        $userId = $authUser['id'] ?? null;
        $role = $authUser['role'] ?? 'student';
        $logStmt = $db->prepare("INSERT INTO activity_logs (user_id, role, action, description) VALUES (?, ?, ?, ?)");
        $logStmt->execute([
            $userId,
            $role,
            'SUBMIT_COUNSELLING',
            "Submitted candidate counselling form ($counselling_id) for $candidate_name"
        ]);
    } catch (Exception $e) {}

    sendResponse(true, 'Candidate counselling form submitted successfully', [
        'counselling_id' => $counselling_id,
        'submitted_at' => date('Y-m-d H:i:s')
    ]);
} catch (Exception $e) {
    sendResponse(false, 'Database error: ' . $e->getMessage(), null, 500);
}
