<?php
// Validate registration invitation token and return role + creator details
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

setCorsHeaders();

$token = trim($_GET['token'] ?? '');

if (empty($token)) {
    sendResponse(false, 'Registration token is required.', null, 400);
}

$db = Database::getConnection();
$stmt = $db->prepare("SELECT r.*, u.role as creator_role, u.unique_id as creator_id_code FROM registration_tokens r JOIN users u ON r.creator_id = u.id WHERE r.token = ? LIMIT 1");
$stmt->execute([$token]);
$tokenData = $stmt->fetch();

if (!$tokenData) {
    sendResponse(false, 'Invalid registration token.', null, 404);
}

if ($tokenData['is_used'] == 1 || $tokenData['status'] !== 'active') {
    sendResponse(false, 'This registration link has already been used or disabled.', null, 400);
}

if (strtotime($tokenData['expires_at']) < time()) {
    $db->prepare("UPDATE registration_tokens SET status = 'expired' WHERE id = ?")->execute([$tokenData['id']]);
    sendResponse(false, 'This registration link has expired.', null, 400);
}

// Fetch Creator Name
$creatorName = $tokenData['creator_id_code'];
if ($tokenData['creator_role'] === 'staff') {
    $sStmt = $db->prepare("SELECT full_name FROM staff WHERE user_id = ?");
    $sStmt->execute([$tokenData['creator_id']]);
    $creatorName = $sStmt->fetchColumn() ?: $creatorName;
} else if ($tokenData['creator_role'] === 'college') {
    $cStmt = $db->prepare("SELECT college_name FROM colleges WHERE user_id = ?");
    $cStmt->execute([$tokenData['creator_id']]);
    $creatorName = $cStmt->fetchColumn() ?: $creatorName;
} else if ($tokenData['creator_role'] === 'trainer') {
    $tStmt = $db->prepare("SELECT full_name FROM trainers WHERE user_id = ?");
    $tStmt->execute([$tokenData['creator_id']]);
    $creatorName = $tStmt->fetchColumn() ?: $creatorName;
}

// Fetch Colleges or Trainers list if registering Trainer or Student without preselected parent
$colleges = [];
$trainers = [];
if ($tokenData['target_role'] === 'trainer') {
    $colStmt = $db->query("SELECT id, college_name, college_id FROM colleges WHERE status = 'active'");
    $colleges = $colStmt->fetchAll();
} else if ($tokenData['target_role'] === 'student') {
    $trnStmt = $db->query("SELECT t.id, t.full_name, t.trainer_id, c.college_name FROM trainers t JOIN colleges c ON t.college_id = c.id WHERE t.status = 'active'");
    $trainers = $trnStmt->fetchAll();
}

sendResponse(true, 'Token is valid', [
    'target_role' => $tokenData['target_role'],
    'creator_name' => $creatorName,
    'creator_role' => $tokenData['creator_role'],
    'parent_entity_id' => $tokenData['parent_entity_id'],
    'colleges' => $colleges,
    'trainers' => $trainers
]);
