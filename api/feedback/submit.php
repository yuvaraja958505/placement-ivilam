<?php
// Submit Candidate Feedback API Endpoint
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
    sendResponse(false, 'Invalid input payload');
}

$db = Database::getConnection();

$candidate_name = $input['candidate_name'] ?? 'Vinoth Kumar';
$student_id = $input['student_id'] ?? null;
$student_code = $input['student_code'] ?? ($authUser['unique_id'] ?? 'STU-00001');
$program_name = $input['program_name'] ?? 'GEET 2.0';
$trainer_name = $input['trainer_name'] ?? 'Prof. Ramesh Kumar';

if ($authUser && $authUser['role'] === 'student') {
    $stQ = $db->prepare("SELECT s.id, s.student_id, s.full_name, t.full_name as trainer_name FROM students s LEFT JOIN trainers t ON s.trainer_id = t.id WHERE s.user_id = ?");
    $stQ->execute([$authUser['user_id']]);
    $stData = $stQ->fetch();

    if ($stData) {
        $student_id = $stData['id'];
        $student_code = $stData['student_id'];
        if (empty($input['candidate_name']) || $input['candidate_name'] === 'Vinoth Kumar') {
            $candidate_name = $stData['full_name'];
        }
        if (!empty($stData['trainer_name'])) {
            $trainer_name = $stData['trainer_name'];
        }
    }
}

$content_feedback = json_encode($input['content_feedback'] ?? []);
$trainer_feedback = json_encode($input['trainer_feedback'] ?? []);
$comments = $input['comments'] ?? '';
$signature_status = $input['signature_status'] ?? 'Pre-signed via KYC';

$feedback_id = 'FDB-' . date('Ymd') . '-' . rand(1000, 9999);

try {
    $stmt = $db->prepare("INSERT INTO student_feedbacks (
        feedback_id, student_id, student_code, candidate_name, program_name, trainer_name,
        content_feedback, trainer_feedback, comments, signature_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

    $stmt->execute([
        $feedback_id,
        $student_id,
        $student_code,
        $candidate_name,
        $program_name,
        $trainer_name,
        $content_feedback,
        $trainer_feedback,
        $comments,
        $signature_status
    ]);

    // Activity log
    try {
        $userId = $authUser['id'] ?? null;
        $role = $authUser['role'] ?? 'student';
        $logStmt = $db->prepare("INSERT INTO activity_logs (user_id, role, action, description) VALUES (?, ?, ?, ?)");
        $logStmt->execute([
            $userId,
            $role,
            'SUBMIT_FEEDBACK',
            "Submitted candidate feedback form ($feedback_id) for candidate $candidate_name"
        ]);
    } catch (Exception $e) {}

    sendResponse(true, 'Candidate feedback submitted successfully', [
        'feedback_id' => $feedback_id,
        'submitted_at' => date('Y-m-d H:i:s')
    ]);
} catch (Exception $e) {
    sendResponse(false, 'Database error: ' . $e->getMessage(), null, 500);
}
