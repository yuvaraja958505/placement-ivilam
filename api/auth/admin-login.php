<?php
// Dedicated Admin Login API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method', null, 405);
}

$input = getJsonInput();
$username = trim($input['username'] ?? '');
$password = trim($input['password'] ?? '');

if (empty($username) || empty($password)) {
    sendResponse(false, 'Admin username and password are required.');
}

$db = Database::getConnection();
$stmt = $db->prepare("SELECT * FROM users WHERE username = :username AND role = 'admin' LIMIT 1");
$stmt->execute([':username' => $username]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    sendResponse(false, 'Invalid Admin username or password.', null, 401);
}

if ($user['status'] !== 'active') {
    sendResponse(false, 'Your Admin account is currently deactivated.', null, 403);
}

$tokenPayload = [
    'user_id' => $user['id'],
    'unique_id' => $user['unique_id'],
    'username' => $user['username'],
    'role' => $user['role'],
    'email' => $user['email']
];

$token = generateToken($tokenPayload);

logActivity($user['id'], 'admin', 'Admin Login', 'Administrator logged in successfully via /admin.');

sendResponse(true, 'Admin login successful', [
    'token' => $token,
    'user' => [
        'id' => $user['id'],
        'unique_id' => $user['unique_id'],
        'username' => $user['username'],
        'full_name' => 'System Administrator',
        'role' => 'admin',
        'email' => $user['email']
    ]
]);
