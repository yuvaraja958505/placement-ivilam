<?php
// System Reports & CSV Data Export API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer']);

$db = Database::getConnection();
$type = trim($_GET['type'] ?? 'student'); // student, college, trainer, staff, placement, kyc

if ($type === 'student') {
    if ($authUser['role'] === 'trainer') {
        $stmt = $db->prepare("SELECT s.student_id, s.full_name, s.email, s.mobile, s.department, s.degree, s.cgpa, s.backlogs, s.placement_status, s.placed_company, s.placed_package, c.college_name, t.full_name as trainer_name, st.full_name as staff_name FROM students s JOIN colleges c ON s.college_id = c.id JOIN trainers t ON s.trainer_id = t.id JOIN staff st ON s.staff_id = st.id WHERE s.trainer_id = (SELECT id FROM trainers WHERE user_id = ?) ORDER BY s.id DESC");
        $stmt->execute([$authUser['user_id']]);
    } else {
        $stmt = $db->query("SELECT s.student_id, s.full_name, s.email, s.mobile, s.department, s.degree, s.cgpa, s.backlogs, s.placement_status, s.placed_company, s.placed_package, c.college_name, t.full_name as trainer_name, st.full_name as staff_name FROM students s JOIN colleges c ON s.college_id = c.id JOIN trainers t ON s.trainer_id = t.id JOIN staff st ON s.staff_id = st.id ORDER BY s.id DESC");
    }
    $data = $stmt->fetchAll();
    sendResponse(true, 'Student report data', $data);
}

if ($type === 'college') {
    $stmt = $db->query("SELECT c.college_id, c.college_name, c.college_code, c.city, c.state, c.email, c.contact_number, c.placement_officer, c.kyc_status, st.full_name as staff_name, (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id) as total_students, (SELECT COUNT(*) FROM students s WHERE s.college_id = c.id AND s.placement_status = 'placed') as placed_students FROM colleges c JOIN staff st ON c.staff_id = st.id ORDER BY c.id DESC");
    $data = $stmt->fetchAll();
    sendResponse(true, 'College report data', $data);
}

if ($type === 'trainer') {
    $stmt = $db->query("SELECT t.trainer_id, t.full_name, t.email, t.mobile, t.qualification, t.specialization, c.college_name, st.full_name as staff_name, (SELECT COUNT(*) FROM students s WHERE s.trainer_id = t.id) as assigned_students FROM trainers t JOIN colleges c ON t.college_id = c.id JOIN staff st ON t.staff_id = st.id ORDER BY t.id DESC");
    $data = $stmt->fetchAll();
    sendResponse(true, 'Trainer report data', $data);
}

if ($type === 'placement') {
    $stmt = $db->query("SELECT pd.drive_id, pd.company_name, pd.job_role, pd.salary_ctc, pd.job_location, pd.application_deadline, pd.status, (SELECT COUNT(*) FROM placement_applications pa WHERE pa.drive_id = pd.id) as applicants, (SELECT COUNT(*) FROM placement_applications pa WHERE pa.drive_id = pd.id AND pa.application_status = 'selected') as selected FROM placement_drives pd ORDER BY pd.id DESC");
    $data = $stmt->fetchAll();
    sendResponse(true, 'Placement report data', $data);
}

sendResponse(false, 'Invalid report type requested.');
