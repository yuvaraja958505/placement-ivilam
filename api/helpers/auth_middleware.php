<?php
// Token Authentication & RBAC Middleware
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';

define('JWT_SECRET', 'PLACEMENT_IVILAM_SECURE_KEY_2026_AGY_PROD');

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    return base64_decode(strtr($data, '-_', '+/'));
}

function generateToken($payload) {
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload['iat'] = time();
    $payload['exp'] = time() + (86400 * 7); // 7 days validity
    
    $base64UrlHeader = base64UrlEncode($header);
    $base64UrlPayload = base64UrlEncode(json_encode($payload));
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, JWT_SECRET, true);
    $base64UrlSignature = base64UrlEncode($signature);
    
    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

function decodeToken($token) {
    $tokenParts = explode('.', $token);
    if (count($tokenParts) !== 3) return null;
    
    $header = base64UrlDecode($tokenParts[0]);
    $payload = base64UrlDecode($tokenParts[1]);
    $signatureProvided = $tokenParts[2];
    
    $base64UrlHeader = base64UrlEncode($header);
    $base64UrlPayload = base64UrlEncode(json_encode(json_decode($payload, true)));
    
    $signature = hash_hmac('sha256', $tokenParts[0] . "." . $tokenParts[1], JWT_SECRET, true);
    $base64UrlSignature = base64UrlEncode($signature);
    
    if ($base64UrlSignature !== $signatureProvided) return null;
    
    $data = json_decode($payload, true);
    if (isset($data['exp']) && $data['exp'] < time()) return null;
    
    return $data;
}

function getAuthUser() {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    
    if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        $token = $matches[1];
        return decodeToken($token);
    }
    
    // Also accept token passed via URL parameter (useful for direct file views and downloads)
    if (!empty($_GET['token'])) {
        return decodeToken($_GET['token']);
    }

    return null;
}

function requireAuth($allowedRoles = []) {
    setCorsHeaders();
    $user = getAuthUser();
    
    if (!$user) {
        sendResponse(false, 'Unauthorized. Please log in.', null, 401);
    }
    
    if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles)) {
        sendResponse(false, 'Forbidden. You do not have permission to access this resource.', null, 403);
    }
    
    return $user;
}
