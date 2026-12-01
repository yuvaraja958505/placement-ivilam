<?php
// API for College Agreement / MOU PDF Management (Upload, View, Download, Delete)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college']);
$db = Database::getConnection();

// Auto-ensure columns exist in colleges
$autoCols = [
    'agreement_file' => 'VARCHAR(255) NULL',
    'agreement_filename' => 'VARCHAR(255) NULL',
    'agreement_uploaded_at' => 'DATETIME NULL'
];
foreach ($autoCols as $col => $def) {
    try { $db->exec("ALTER TABLE colleges ADD COLUMN `$col` $def"); } catch (Exception $e) {}
}

$method = $_SERVER['REQUEST_METHOD'];

// Helper to resolve target college ID and record
function resolveCollege($db, $authUser, $requestedId = null) {
    if ($authUser['role'] === 'college') {
        $stmt = $db->prepare("SELECT * FROM colleges WHERE user_id = ?");
        $stmt->execute([$authUser['user_id']]);
        return $stmt->fetch();
    }

    $cId = (int)($requestedId ?: ($_GET['id'] ?? $_GET['college_id'] ?? $_POST['college_id'] ?? $_POST['id'] ?? 0));
    if (!$cId) {
        return null;
    }

    $stmt = $db->prepare("SELECT * FROM colleges WHERE id = ?");
    $stmt->execute([$cId]);
    return $stmt->fetch();
}

// ---------------------------------------------------------
// GET: View or Download Agreement PDF
// ---------------------------------------------------------
if ($method === 'GET') {
    $college = resolveCollege($db, $authUser);
    if (!$college) {
        sendResponse(false, 'College record not found.', null, 404);
    }

    if (empty($college['agreement_file'])) {
        sendResponse(false, 'No agreement document found for this college.', null, 404);
    }

    // Resolve physical file path on server
    $relPath = ltrim($college['agreement_file'], '/');
    // Normalize path whether it starts with api/ or not
    if (str_starts_with($relPath, 'api/')) {
        $fullPath = dirname(__DIR__, 2) . '/' . $relPath;
    } else {
        $fullPath = dirname(__DIR__) . '/' . $relPath;
    }

    if (!file_exists($fullPath)) {
        // Fallback check in uploads/agreements/
        $altPath = __DIR__ . '/../uploads/agreements/' . basename($college['agreement_file']);
        if (file_exists($altPath)) {
            $fullPath = $altPath;
        } else {
            sendResponse(false, 'Agreement file does not exist on disk.', null, 404);
        }
    }

    $originalName = $college['agreement_filename'] ?: ($college['college_code'] . '_Agreement.pdf');
    if (!str_ends_with(strtolower($originalName), '.pdf')) {
        $originalName .= '.pdf';
    }

    $isDownload = isset($_GET['download']) && $_GET['download'] == '1';
    $isView = isset($_GET['view']) && $_GET['view'] == '1';

    if ($isDownload || $isView) {
        // Clear any previous output buffers
        if (ob_get_level()) {
            ob_end_clean();
        }

        $disposition = $isDownload ? 'attachment' : 'inline';
        header('Content-Type: application/pdf');
        header('Content-Disposition: ' . $disposition . '; filename="' . rawurlencode($originalName) . '"; filename*=UTF-8\'\'' . rawurlencode($originalName));
        header('Content-Length: ' . filesize($fullPath));
        header('Cache-Control: private, max-age=3600, must-revalidate');
        header('Pragma: public');
        readfile($fullPath);
        exit;
    }

    // Default JSON metadata response
    sendResponse(true, 'Agreement details retrieved', [
        'college_id' => $college['id'],
        'college_name' => $college['college_name'],
        'college_code' => $college['college_code'],
        'agreement_file' => $college['agreement_file'],
        'agreement_filename' => $college['agreement_filename'],
        'agreement_uploaded_at' => $college['agreement_uploaded_at'],
        'view_url' => '/api/colleges/agreement.php?id=' . $college['id'] . '&view=1',
        'download_url' => '/api/colleges/agreement.php?id=' . $college['id'] . '&download=1'
    ]);
}

// ---------------------------------------------------------
// POST: Upload or Replace Agreement PDF
// ---------------------------------------------------------
if ($method === 'POST') {
    $action = $_POST['action'] ?? 'upload';

    if ($action === 'delete') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can remove agreements.', null, 403);
        }

        $college = resolveCollege($db, $authUser);
        if (!$college) {
            sendResponse(false, 'College record not found.', null, 404);
        }

        if (!empty($college['agreement_file'])) {
            $fName = basename($college['agreement_file']);
            $diskPath = __DIR__ . '/../uploads/agreements/' . $fName;
            if (file_exists($diskPath)) {
                @unlink($diskPath);
            }
        }

        $db->prepare("UPDATE colleges SET agreement_file = NULL, agreement_filename = NULL, agreement_uploaded_at = NULL WHERE id = ?")
           ->execute([$college['id']]);

        logActivity($authUser['user_id'], $authUser['role'], 'Agreement Removed', "Removed agreement for college {$college['college_name']} ({$college['college_id']}).");

        sendResponse(true, 'Agreement removed successfully.', [
            'college_id' => $college['id']
        ]);
    }

    // Upload logic
    $college = resolveCollege($db, $authUser);
    if (!$college) {
        sendResponse(false, 'College not found or ID missing.', null, 404);
    }

    $fileField = isset($_FILES['agreement_pdf']) ? 'agreement_pdf' : (isset($_FILES['file']) ? 'file' : null);
    if (!$fileField || !isset($_FILES[$fileField]) || $_FILES[$fileField]['error'] !== UPLOAD_ERR_OK) {
        sendResponse(false, 'Please select a valid PDF file to upload.');
    }

    $uploaded = $_FILES[$fileField];
    $originalFilename = $uploaded['name'];
    $fileExt = strtolower(pathinfo($originalFilename, PATHINFO_EXTENSION));

    if ($fileExt !== 'pdf') {
        sendResponse(false, 'Only PDF documents (.pdf) are accepted for the agreement.');
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $uploaded['tmp_name']);
    finfo_close($finfo);

    if ($mimeType !== 'application/pdf' && $mimeType !== 'application/x-pdf') {
        sendResponse(false, 'Invalid file content. File must be a valid PDF document.');
    }

    // 20MB limit for scanned agreements
    if ($uploaded['size'] > 20 * 1024 * 1024) {
        sendResponse(false, 'Agreement PDF file size cannot exceed 20MB.');
    }

    $uploadDir = __DIR__ . '/../uploads/agreements/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }

    // Remove previous agreement file if it exists to avoid disk bloat
    if (!empty($college['agreement_file'])) {
        $oldFile = $uploadDir . basename($college['agreement_file']);
        if (file_exists($oldFile)) {
            @unlink($oldFile);
        }
    }

    $safeCode = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $college['college_code'] ?: $college['college_id']);
    $newFileName = 'AGREEMENT_' . $safeCode . '_' . time() . '_' . bin2hex(random_bytes(3)) . '.pdf';
    $destination = $uploadDir . $newFileName;
    $relativePath = '/api/uploads/agreements/' . $newFileName;

    if (!move_uploaded_file($uploaded['tmp_name'], $destination)) {
        sendResponse(false, 'Failed to save uploaded agreement on server.');
    }

    // Update database
    $now = date('Y-m-d H:i:s');
    $upStmt = $db->prepare("UPDATE colleges SET agreement_file = ?, agreement_filename = ?, agreement_uploaded_at = ? WHERE id = ?");
    $upStmt->execute([$relativePath, $originalFilename, $now, $college['id']]);

    logActivity($authUser['user_id'], $authUser['role'], 'Agreement Uploaded', "Uploaded agreement PDF for {$college['college_name']} ({$college['college_id']}): $originalFilename");

    sendResponse(true, 'Agreement PDF uploaded successfully!', [
        'college_id' => $college['id'],
        'agreement_file' => $relativePath,
        'agreement_filename' => $originalFilename,
        'agreement_uploaded_at' => $now,
        'view_url' => '/api/colleges/agreement.php?id=' . $college['id'] . '&view=1',
        'download_url' => '/api/colleges/agreement.php?id=' . $college['id'] . '&download=1'
    ]);
}
