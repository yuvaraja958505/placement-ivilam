<?php
// Auto ID Generator Helper
require_once __DIR__ . '/../config/database.php';

function generateUniqueId($prefix, $tableName, $columnName) {
    $db = Database::getConnection();
    
    // Find highest existing ID with prefix
    $query = "SELECT $columnName FROM $tableName WHERE $columnName LIKE :prefix ORDER BY id DESC LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->execute([':prefix' => $prefix . '-%']);
    $lastId = $stmt->fetchColumn();
    
    if ($lastId) {
        $parts = explode('-', $lastId);
        $num = intval(end($parts)) + 1;
    } else {
        $num = 1;
    }
    
    return sprintf("%s-%05d", $prefix, $num);
}
