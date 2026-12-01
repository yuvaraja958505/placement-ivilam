<?php
// Header Notifications API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $db->prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 15");
    $stmt->execute([$authUser['user_id']]);
    $notifications = $stmt->fetchAll();
    
    // If no specific notifications, provide relevant dynamic system alerts
    if (empty($notifications)) {
        $notifications = [
            [
                'id' => 1,
                'title' => 'Welcome to Placement Portal',
                'message' => 'Logged in as ' . strtoupper($authUser['role']) . ' (' . $authUser['unique_id'] . ').',
                'type' => 'info',
                'is_read' => 0,
                'created_at' => date('Y-m-d H:i:s')
            ]
        ];
    }
    
    sendResponse(true, 'Notifications retrieved', $notifications);
}

if ($method === 'POST') {
    $db->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?")->execute([$authUser['user_id']]);
    sendResponse(true, 'Notifications marked as read.');
}
