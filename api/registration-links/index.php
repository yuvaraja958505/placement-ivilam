<?php
// Registration Links Management API
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(); // Admin, Staff, College, Trainer can issue invite links

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // List registration links created by this user or all if admin
    if ($authUser['role'] === 'admin') {
        $stmt = $db->prepare("SELECT r.*, u.role as creator_role, u.unique_id as creator_unique_id FROM registration_tokens r JOIN users u ON r.creator_id = u.id ORDER BY r.id DESC");
        $stmt->execute();
    } else {
        $stmt = $db->prepare("SELECT r.*, u.role as creator_role, u.unique_id as creator_unique_id FROM registration_tokens r JOIN users u ON r.creator_id = u.id WHERE r.creator_id = ? ORDER BY r.id DESC");
        $stmt->execute([$authUser['user_id']]);
    }
    $links = $stmt->fetchAll();
    sendResponse(true, 'Registration links retrieved', $links);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';

    if ($action === 'create') {
        $targetRole = $input['target_role'] ?? '';
        $parentEntityId = $input['parent_entity_id'] ?? null;
        
        // Role permission validation for link creation hierarchy
        // Admin -> Staff
        // Staff -> College
        // College -> Trainer
        // Trainer -> Student
        $allowedHierarchy = [
            'admin' => ['staff', 'college', 'trainer', 'student'],
            'staff' => ['college', 'trainer', 'student'],
            'college' => ['trainer', 'student'],
            'trainer' => ['student']
        ];
        
        if (!isset($allowedHierarchy[$authUser['role']]) || !in_array($targetRole, $allowedHierarchy[$authUser['role']])) {
            sendResponse(false, "As a " . strtoupper($authUser['role']) . ", you cannot generate invitation links for " . strtoupper($targetRole) . ".");
        }
        
        // Generate secure 32-byte hex token
        $token = bin2hex(random_bytes(16));
        $expiresAt = date('Y-m-d H:i:s', strtotime('+7 days'));
        
        $stmt = $db->prepare("INSERT INTO registration_tokens (token, target_role, creator_id, parent_entity_id, expires_at) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$token, $targetRole, $authUser['user_id'], $parentEntityId, $expiresAt]);
        
        logActivity($authUser['user_id'], $authUser['role'], 'Generate Invite Link', "Generated registration link for target role: $targetRole.");
        
        sendResponse(true, 'Registration link generated successfully', [
            'token' => $token,
            'target_role' => $targetRole,
            'link' => "/register/{$targetRole}/{$token}",
            'expires_at' => $expiresAt
        ]);
    }
    
    if ($action === 'disable') {
        $tokenId = $input['token_id'] ?? 0;
        $stmt = $db->prepare("UPDATE registration_tokens SET status = 'disabled' WHERE id = ? AND (creator_id = ? OR ? = 'admin')");
        $stmt->execute([$tokenId, $authUser['user_id'], $authUser['role']]);
        sendResponse(true, 'Registration link disabled.');
    }
    
    if ($action === 'regenerate') {
        $tokenId = $input['token_id'] ?? 0;
        $newToken = bin2hex(random_bytes(16));
        $expiresAt = date('Y-m-d H:i:s', strtotime('+7 days'));
        
        $stmt = $db->prepare("UPDATE registration_tokens SET token = ?, expires_at = ?, status = 'active', is_used = 0 WHERE id = ? AND (creator_id = ? OR ? = 'admin')");
        $stmt->execute([$newToken, $expiresAt, $tokenId, $authUser['user_id'], $authUser['role']]);
        
        sendResponse(true, 'Registration link regenerated.', [
            'token' => $newToken,
            'expires_at' => $expiresAt
        ]);
    }
}
