<?php
// Audit Activity Logger Helper
require_once __DIR__ . '/../config/database.php';

function logActivity($userId, $role, $action, $description) {
    try {
        $db = Database::getConnection();
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        
        $stmt = $db->prepare("INSERT INTO activity_logs (user_id, role, action, description, ip_address) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $role, $action, $description, $ip]);
    } catch (Exception $e) {
        // Silently log or ignore failure to prevent blocking main transaction
        error_log("Failed to insert activity log: " . $e->getMessage());
    }
}
