<?php
// Student Wallet & Transaction History API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['student', 'admin', 'staff', 'trainer', 'college']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

// Auto-ensure student_wallet_transactions table exists
try {
    $db->exec("CREATE TABLE IF NOT EXISTS `student_wallet_transactions` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `student_id` INT NULL,
        `user_id` INT NOT NULL,
        `txn_id` VARCHAR(50) NOT NULL UNIQUE,
        `date_time` DATETIME NOT NULL,
        `title` VARCHAR(255) NOT NULL,
        `category` VARCHAR(100) NOT NULL DEFAULT 'Stipend',
        `type` ENUM('credit', 'debit') NOT NULL,
        `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        `status` ENUM('Success', 'Pending', 'Failed') NOT NULL DEFAULT 'Success',
        `ref_no` VARCHAR(100) NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_wallet_user (`user_id`),
        INDEX idx_wallet_student (`student_id`),
        INDEX idx_wallet_txn (`txn_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
} catch (Exception $e) {}

// GET /api/wallet/index.php
if ($method === 'GET') {
    $targetUserId = $authUser['user_id'];
    $targetStudentId = null;

    // Admin/Staff can query specific student
    if (in_array($authUser['role'], ['admin', 'staff', 'trainer'])) {
        if (!empty($_GET['student_id'])) {
            $stuQ = $db->prepare("SELECT id, user_id FROM students WHERE id = ? OR student_id = ?");
            $stuQ->execute([$_GET['student_id'], $_GET['student_id']]);
            $found = $stuQ->fetch();
            if ($found) {
                $targetStudentId = $found['id'];
                $targetUserId = $found['user_id'];
            }
        } else if (!empty($_GET['user_id'])) {
            $targetUserId = (int)$_GET['user_id'];
        }
    } else {
        // Find matching student id for current user
        $stuQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
        $stuQ->execute([$targetUserId]);
        $targetStudentId = $stuQ->fetchColumn() ?: null;
    }

    // Auto-seed if this user has 0 transactions
    $countCheck = $db->prepare("SELECT COUNT(*) FROM student_wallet_transactions WHERE user_id = ?");
    $countCheck->execute([$targetUserId]);
    if ($countCheck->fetchColumn() == 0) {
        $rNum = rand(100000, 999999);
        $seedStmt = $db->prepare("INSERT INTO student_wallet_transactions 
            (student_id, user_id, txn_id, date_time, title, category, type, amount, status, ref_no) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        $seedStmt->execute([$targetStudentId, $targetUserId, "TXN-90{$rNum}", date('Y-m-d H:i:s', strtotime('-1 days')), 'Monthly Training Stipend - Current Term', 'Stipend', 'credit', 3500.00, 'Success', "UPI/{$rNum}8921/STIPEND"]);
        $seedStmt->execute([$targetStudentId, $targetUserId, "TXN-89{$rNum}", date('Y-m-d H:i:s', strtotime('-6 days')), 'Full Stack Skill Assessment Fee', 'Fee Payment', 'debit', 750.00, 'Success', "PAY/{$rNum}401/EXAM"]);
        $seedStmt->execute([$targetStudentId, $targetUserId, "TXN-88{$rNum}", date('Y-m-d H:i:s', strtotime('-14 days')), 'Peer Referral & Hackathon Reward Bonus', 'Reward', 'credit', 500.00, 'Success', "UPI/{$rNum}8475/BONUS"]);
        $seedStmt->execute([$targetStudentId, $targetUserId, "TXN-87{$rNum}", date('Y-m-d H:i:s', strtotime('-24 days')), 'Lab Access & Course Materials Allowance', 'Refund', 'credit', 1200.00, 'Success', "REF/{$rNum}6192/LAB"]);
        $seedStmt->execute([$targetStudentId, $targetUserId, "TXN-86{$rNum}", date('Y-m-d H:i:s', strtotime('-34 days')), 'AWS Cloud Certification Registration Fee', 'Fee Payment', 'debit', 1500.00, 'Success', "PAY/{$rNum}1540/CERT"]);
    }

    // Filters
    $filterType = trim($_GET['type'] ?? 'all');
    $search = trim($_GET['search'] ?? '');

    $where = ["user_id = :uid"];
    $params = [':uid' => $targetUserId];

    if ($filterType === 'credit' || $filterType === 'debit') {
        $where[] = "type = :type";
        $params[':type'] = $filterType;
    }

    if (!empty($search)) {
        $where[] = "(title LIKE :s OR txn_id LIKE :s OR category LIKE :s OR ref_no LIKE :s)";
        $params[':s'] = "%$search%";
    }

    $sql = "SELECT * FROM student_wallet_transactions WHERE " . implode(' AND ', $where) . " ORDER BY date_time DESC, id DESC";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $transactions = $stmt->fetchAll();

    // Summary calculations across all user transactions
    $sumStmt = $db->prepare("SELECT 
        COALESCE(SUM(CASE WHEN type = 'credit' AND status = 'Success' THEN amount ELSE 0 END), 0) as total_credits,
        COALESCE(SUM(CASE WHEN type = 'debit' AND status = 'Success' THEN amount ELSE 0 END), 0) as total_debits,
        COUNT(*) as total_count
        FROM student_wallet_transactions WHERE user_id = ?");
    $sumStmt->execute([$targetUserId]);
    $summary = $sumStmt->fetch();

    $totalCredits = (float)$summary['total_credits'];
    $totalDebits = (float)$summary['total_debits'];
    $balance = $totalCredits - $totalDebits;

    sendResponse(true, 'Wallet history retrieved', [
        'balance' => $balance,
        'total_credits' => $totalCredits,
        'total_debits' => $totalDebits,
        'total_transactions' => (int)$summary['total_count'],
        'transactions' => $transactions
    ]);
}

// POST /api/wallet/index.php (Add funds / record debit)
if ($method === 'POST') {
    $input = getJsonInput();
    $amount = (float)($input['amount'] ?? 0);

    if ($amount <= 0) {
        sendResponse(false, 'Amount must be greater than zero.', null, 400);
    }

    $targetUserId = $authUser['user_id'];
    $type = in_array($input['type'] ?? '', ['credit', 'debit']) ? $input['type'] : 'credit';
    $title = trim($input['title'] ?? ($type === 'credit' ? 'Student Wallet Top-up' : 'Fee Payment'));
    $category = trim($input['category'] ?? ($type === 'credit' ? 'Top-up' : 'Fee Payment'));

    // Find student ID if available
    $stuQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
    $stuQ->execute([$targetUserId]);
    $studentId = $stuQ->fetchColumn() ?: null;

    $txnId = 'TXN-' . rand(100000, 999999);
    $refNo = 'UPI/' . rand(100000000000, 999999999999) . '/' . strtoupper(substr($category, 0, 6));
    $now = date('Y-m-d H:i:s');

    $insStmt = $db->prepare("INSERT INTO student_wallet_transactions 
        (student_id, user_id, txn_id, date_time, title, category, type, amount, status, ref_no) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Success', ?)");
    
    $insStmt->execute([$studentId, $targetUserId, $txnId, $now, $title, $category, $type, $amount, $refNo]);

    // Recalculate balance
    $sumStmt = $db->prepare("SELECT 
        COALESCE(SUM(CASE WHEN type = 'credit' AND status = 'Success' THEN amount ELSE 0 END), 0) -
        COALESCE(SUM(CASE WHEN type = 'debit' AND status = 'Success' THEN amount ELSE 0 END), 0) as balance
        FROM student_wallet_transactions WHERE user_id = ?");
    $sumStmt->execute([$targetUserId]);
    $newBalance = (float)$sumStmt->fetchColumn();

    sendResponse(true, 'Transaction completed successfully.', [
        'txn_id' => $txnId,
        'ref_no' => $refNo,
        'amount' => $amount,
        'type' => $type,
        'new_balance' => $newBalance
    ]);
}
