<?php
// KYC Records Management API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $targetRole = trim($_GET['target_role'] ?? '');
    $status = trim($_GET['status'] ?? '');
    
    $query = "SELECT k.*, u.unique_id, u.role as user_role, u.email
              FROM kyc_records k
              JOIN users u ON k.user_id = u.id";
              
    $params = [];
    $where = [];
    
    if ($authUser['role'] === 'student' || $authUser['role'] === 'college') {
        $where[] = "k.user_id = :user_id";
        $params[':user_id'] = $authUser['user_id'];
    } else if ($authUser['role'] === 'trainer') {
        if ($targetRole === 'student') {
            $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
            $trnQ->execute([$authUser['user_id']]);
            $trainerId = $trnQ->fetchColumn();
            if ($trainerId) {
                $where[] = "k.user_id IN (SELECT user_id FROM students WHERE trainer_id = :t_id)";
                $params[':t_id'] = $trainerId;
            } else {
                $where[] = "1 = 0";
            }
        } else {
            $where[] = "k.user_id = :user_id";
            $params[':user_id'] = $authUser['user_id'];
        }
    }
    
    if (!empty($status)) {
        $where[] = "k.status = :status";
        $params[':status'] = $status;
    }

    if (!empty($targetRole)) {
        $where[] = "u.role = :target_role";
        $params[':target_role'] = $targetRole;
    }
    
    if (!empty($where)) {
        $query .= " WHERE " . implode(" AND ", $where);
    }
    
    $stmt = $db->prepare($query . " ORDER BY k.id DESC");
    $stmt->execute($params);
    $records = $stmt->fetchAll();
    
    // Attach profile details
    foreach ($records as &$rec) {
        if ($rec['user_role'] === 'student') {
            $nameStmt = $db->prepare("SELECT s.full_name, s.student_id, s.mobile, s.department, s.degree, s.kyc_status, c.college_name 
                                      FROM students s LEFT JOIN colleges c ON s.college_id = c.id WHERE s.user_id = ?");
            $nameStmt->execute([$rec['user_id']]);
            $sData = $nameStmt->fetch();
            $rec['owner_name'] = $sData['full_name'] ?? $rec['unique_id'];
            $rec['owner_code'] = $sData['student_id'] ?? $rec['unique_id'];
            $rec['mobile'] = $sData['mobile'] ?? '';
            $rec['department'] = $sData['department'] ?? '';
            $rec['degree'] = $sData['degree'] ?? '';
            $rec['college_name'] = $sData['college_name'] ?? '';
            $rec['profile_kyc_status'] = $sData['kyc_status'] ?? 'pending';
        } else if ($rec['user_role'] === 'trainer') {
            $nameStmt = $db->prepare("SELECT t.full_name, t.trainer_id, t.mobile, t.specialization, t.qualification, t.kyc_status, c.college_name 
                                      FROM trainers t LEFT JOIN colleges c ON t.college_id = c.id WHERE t.user_id = ?");
            $nameStmt->execute([$rec['user_id']]);
            $tData = $nameStmt->fetch();
            $rec['owner_name'] = $tData['full_name'] ?? $rec['unique_id'];
            $rec['owner_code'] = $tData['trainer_id'] ?? $rec['unique_id'];
            $rec['mobile'] = $tData['mobile'] ?? '';
            $rec['specialization'] = $tData['specialization'] ?? '';
            $rec['qualification'] = $tData['qualification'] ?? '';
            $rec['college_name'] = $tData['college_name'] ?? '';
            $rec['profile_kyc_status'] = $tData['kyc_status'] ?? 'pending';
        } else if ($rec['user_role'] === 'college') {
            $nameStmt = $db->prepare("SELECT college_name, college_id, contact_number, city, state, kyc_status FROM colleges WHERE user_id = ?");
            $nameStmt->execute([$rec['user_id']]);
            $cData = $nameStmt->fetch();
            $rec['owner_name'] = $cData['college_name'] ?? $rec['unique_id'];
            $rec['owner_code'] = $cData['college_id'] ?? $rec['unique_id'];
            $rec['mobile'] = $cData['contact_number'] ?? '';
            $rec['college_name'] = $cData['college_name'] ?? '';
            $rec['profile_kyc_status'] = $cData['kyc_status'] ?? 'pending';
        }
    }
    
    sendResponse(true, 'KYC records retrieved', $records);
}
