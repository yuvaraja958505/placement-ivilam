<?php
// Organization Hierarchy Visualizer API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff']);

$db = Database::getConnection();

// Fetch Staff
$staffStmt = $db->query("SELECT id, staff_id, full_name, email, mobile, department, designation, status FROM staff ORDER BY id ASC");
$staffMembers = $staffStmt->fetchAll();

$hierarchy = [];

foreach ($staffMembers as $staff) {
    // Fetch Colleges under Staff
    $colStmt = $db->prepare("SELECT id, college_id, college_name, college_code, city, email, contact_number, kyc_status, status FROM colleges WHERE staff_id = ? ORDER BY id ASC");
    $colStmt->execute([$staff['id']]);
    $colleges = $colStmt->fetchAll();
    
    $collegeNodes = [];
    foreach ($colleges as $college) {
        // Fetch Trainers under College
        $trnStmt = $db->prepare("SELECT t.id, t.trainer_id, t.full_name, t.email, t.mobile, t.qualification, t.specialization, t.kyc_status, t.status, COALESCE(u.plain_password, t.plain_password, 'trainer123') as plain_password FROM trainers t LEFT JOIN users u ON (t.user_id = u.id OR t.trainer_id = u.unique_id) WHERE t.college_id = ? ORDER BY t.id ASC");
        $trnStmt->execute([$college['id']]);
        $trainers = $trnStmt->fetchAll();
        
        $trainerNodes = [];
        foreach ($trainers as $trainer) {
            // Fetch Students under Trainer
            $stuStmt = $db->prepare("SELECT id, student_id, full_name, email, mobile, department, degree, cgpa, placement_status, placed_company, placed_package, kyc_status, status FROM students WHERE trainer_id = ? ORDER BY id ASC");
            $stuStmt->execute([$trainer['id']]);
            $students = $stuStmt->fetchAll();
            
            $trainerNodes[] = [
                'id' => $trainer['id'],
                'trainer_id' => $trainer['trainer_id'],
                'full_name' => $trainer['full_name'],
                'email' => $trainer['email'],
                'mobile' => $trainer['mobile'],
                'plain_password' => $trainer['plain_password'] ?? 'trainer123',
                'qualification' => $trainer['qualification'],
                'specialization' => $trainer['specialization'],
                'kyc_status' => $trainer['kyc_status'],
                'status' => $trainer['status'],
                'students' => $students
            ];
        }
        
        $collegeNodes[] = [
            'id' => $college['id'],
            'college_id' => $college['college_id'],
            'college_name' => $college['college_name'],
            'college_code' => $college['college_code'],
            'city' => $college['city'],
            'email' => $college['email'],
            'contact_number' => $college['contact_number'],
            'kyc_status' => $college['kyc_status'],
            'status' => $college['status'],
            'trainers' => $trainerNodes
        ];
    }
    
    $hierarchy[] = [
        'id' => $staff['id'],
        'staff_id' => $staff['staff_id'],
        'full_name' => $staff['full_name'],
        'email' => $staff['email'],
        'mobile' => $staff['mobile'],
        'department' => $staff['department'],
        'designation' => $staff['designation'],
        'status' => $staff['status'],
        'colleges' => $collegeNodes
    ];
}

sendResponse(true, 'Hierarchy data retrieved', [
    'admin' => [
        'title' => 'SYSTEM ADMINISTRATOR',
        'staff_count' => count($hierarchy)
    ],
    'staff_tree' => $hierarchy
]);
