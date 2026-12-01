<?php
require_once __DIR__ . '/../api/config/database.php';

try {
    $db = Database::getConnection();

    // Create student_wallet_transactions table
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

    echo "student_wallet_transactions table created or already exists.\n";

    // Seed default sample transactions for existing students if table is empty
    $count = $db->query("SELECT COUNT(*) FROM student_wallet_transactions")->fetchColumn();
    if ($count == 0) {
        $students = $db->query("SELECT id, user_id, student_id, full_name FROM students")->fetchAll();
        $stmt = $db->prepare("INSERT INTO student_wallet_transactions 
            (student_id, user_id, txn_id, date_time, title, category, type, amount, status, ref_no) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

        foreach ($students as $stu) {
            $uId = $stu['user_id'];
            $sId = $stu['id'];
            $rNum = rand(100000, 999999);

            $stmt->execute([
                $sId, $uId, "TXN-90{$rNum}", date('Y-m-d H:i:s', strtotime('-2 days')),
                'Monthly Training Stipend - Current Term', 'Stipend', 'credit', 3500.00, 'Success', "UPI/{$rNum}8921/STIPEND"
            ]);

            $stmt->execute([
                $sId, $uId, "TXN-89{$rNum}", date('Y-m-d H:i:s', strtotime('-7 days')),
                'Full Stack Skill Assessment Fee', 'Fee Payment', 'debit', 750.00, 'Success', "PAY/{$rNum}401/EXAM"
            ]);

            $stmt->execute([
                $sId, $uId, "TXN-88{$rNum}", date('Y-m-d H:i:s', strtotime('-15 days')),
                'Peer Referral & Hackathon Reward Bonus', 'Reward', 'credit', 500.00, 'Success', "UPI/{$rNum}8475/BONUS"
            ]);

            $stmt->execute([
                $sId, $uId, "TXN-87{$rNum}", date('Y-m-d H:i:s', strtotime('-25 days')),
                'Lab Access & Course Materials Allowance', 'Refund', 'credit', 1200.00, 'Success', "REF/{$rNum}6192/LAB"
            ]);

            $stmt->execute([
                $sId, $uId, "TXN-86{$rNum}", date('Y-m-d H:i:s', strtotime('-35 days')),
                'AWS Cloud Certification Registration Fee', 'Fee Payment', 'debit', 1500.00, 'Success', "PAY/{$rNum}1540/CERT"
            ]);
        }
        echo "Seeded default wallet transactions for " . count($students) . " students.\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
