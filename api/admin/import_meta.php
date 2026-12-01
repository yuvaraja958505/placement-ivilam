<?php
// API to fetch dropdown lists & existing emails/phones for Excel Import validation
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff']);
$db = Database::getConnection();

// Fetch Colleges
$colleges = $db->query("SELECT id, college_id, college_name, college_code, city FROM colleges WHERE status = 'active' ORDER BY college_name ASC")->fetchAll();

// Fetch Trainers
$trainers = $db->query("SELECT id, trainer_id, full_name, college_id, email, mobile FROM trainers WHERE status = 'active' ORDER BY full_name ASC")->fetchAll();

// Fetch Staff
$staff = $db->query("SELECT id, staff_id, full_name, email FROM staff WHERE status = 'active' ORDER BY full_name ASC")->fetchAll();

// Fetch Existing Emails and Phones across system for quick duplicate check
$existingUsers = $db->query("SELECT email, phone as mobile, unique_id, role FROM users")->fetchAll();

$existingEmails = [];
$existingMobiles = [];
foreach ($existingUsers as $u) {
    if (!empty($u['email'])) {
        $existingEmails[strtolower(trim($u['email']))] = [
            'unique_id' => $u['unique_id'],
            'role' => $u['role']
        ];
    }
    if (!empty($u['mobile'])) {
        $existingMobiles[trim($u['mobile'])] = [
            'unique_id' => $u['unique_id'],
            'role' => $u['role']
        ];
    }
}

sendResponse(true, 'Import metadata retrieved successfully', [
    'colleges' => $colleges,
    'trainers' => $trainers,
    'staff' => $staff,
    'existing_emails' => $existingEmails,
    'existing_mobiles' => $existingMobiles
]);
