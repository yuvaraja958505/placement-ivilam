<?php
// Placement Drives & Applications API Endpoint
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth_middleware.php';
require_once __DIR__ . '/../helpers/id_generator.php';
require_once __DIR__ . '/../helpers/activity_logger.php';

setCorsHeaders();

$authUser = requireAuth(['admin', 'staff', 'college', 'trainer', 'student']);

$db = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $driveId = intval($_GET['id'] ?? 0);
    
    // Single Placement Drive Details & Applications
    if ($driveId > 0) {
        $stmt = $db->prepare("SELECT * FROM placement_drives WHERE id = ?");
        $stmt->execute([$driveId]);
        $drive = $stmt->fetch();
        if (!$drive) sendResponse(false, 'Placement drive not found', null, 404);
        
        // Fetch applications under drive
        if ($authUser['role'] === 'trainer') {
            $trnQ = $db->prepare("SELECT id FROM trainers WHERE user_id = ?");
            $trnQ->execute([$authUser['user_id']]);
            $trainerId = $trnQ->fetchColumn();

            $appStmt = $db->prepare("SELECT pa.*, s.student_id as student_code, s.full_name, s.email, s.cgpa, s.department, c.college_name FROM placement_applications pa JOIN students s ON pa.student_id = s.id JOIN colleges c ON s.college_id = c.id WHERE pa.drive_id = ? AND s.trainer_id = ? ORDER BY pa.id DESC");
            $appStmt->execute([$driveId, $trainerId]);
        } else {
            $appStmt = $db->prepare("SELECT pa.*, s.student_id as student_code, s.full_name, s.email, s.cgpa, s.department, c.college_name FROM placement_applications pa JOIN students s ON pa.student_id = s.id JOIN colleges c ON s.college_id = c.id WHERE pa.drive_id = ? ORDER BY pa.id DESC");
            $appStmt->execute([$driveId]);
        }
        $drive['applications'] = $appStmt->fetchAll();
        
        sendResponse(true, 'Placement drive details retrieved', $drive);
    }
    
    // Drives List
    $drivesStmt = $db->query("SELECT d.*, 
        (SELECT COUNT(*) FROM placement_applications pa WHERE pa.drive_id = d.id) as total_applicants,
        (SELECT COUNT(*) FROM placement_applications pa WHERE pa.drive_id = d.id AND pa.application_status = 'selected') as total_selected
        FROM placement_drives d ORDER BY d.id DESC");
    $drives = $drivesStmt->fetchAll();
    
    // Check if student has applied
    if ($authUser['role'] === 'student') {
        $stQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
        $stQ->execute([$authUser['user_id']]);
        $studentId = $stQ->fetchColumn();
        
        foreach ($drives as &$d) {
            $checkApp = $db->prepare("SELECT application_status FROM placement_applications WHERE drive_id = ? AND student_id = ?");
            $checkApp->execute([$d['id'], $studentId]);
            $appStatus = $checkApp->fetchColumn();
            $d['has_applied'] = $appStatus ? true : false;
            $d['my_application_status'] = $appStatus ?: 'not_applied';
        }
    }
    
    sendResponse(true, 'Placement drives retrieved', $drives);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';
    
    if ($action === 'create') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can create placement drives.', null, 403);
        }
        
        $companyName = trim($input['company_name'] ?? '');
        $jobRole = trim($input['job_role'] ?? '');
        $category = trim($input['category'] ?? 'IT');
        $designation = trim($input['designation'] ?? '');
        $jobLocation = trim($input['job_location'] ?? 'City, State');
        $jobType = trim($input['job_type'] ?? 'Full Time');
        $interviewMode = trim($input['interview_mode'] ?? 'Online');
        $qualification = trim($input['qualification'] ?? 'Any');
        $minExperience = intval($input['min_experience'] ?? 0);
        $maxExperience = intval($input['max_experience'] ?? 0);
        $minSalary = trim($input['min_salary'] ?? '300000');
        $maxSalary = trim($input['max_salary'] ?? '600000');
        $workingHours = trim($input['working_hours'] ?? '9 AM - 6 PM');
        $deadline = trim($input['application_deadline'] ?? date('Y-m-d', strtotime('+30 days')));
        $status = trim($input['status'] ?? 'open');
        $jobDescription = trim($input['job_description'] ?? '');
        $applyCode = trim($input['apply_code'] ?? '');
        $applyLink = trim($input['apply_link'] ?? '');
        $applyGuide = trim($input['apply_guide'] ?? '');
        
        if (empty($companyName) || empty($jobRole)) {
            sendResponse(false, 'Company Name and Job Title / Role are required.');
        }

        $salaryCtc = "₹{$minSalary} - ₹{$maxSalary}/yr";
        $uniqueId = generateUniqueId('PLC', 'placement_drives', 'drive_id');
        
        $stmt = $db->prepare("INSERT INTO placement_drives (
            drive_id, company_name, job_role, category, designation, job_location, job_type, 
            interview_mode, qualification, min_experience, max_experience, min_salary, max_salary, 
            working_hours, salary_ctc, application_deadline, status, job_description, 
            apply_code, apply_link, apply_guide, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        
        $stmt->execute([
            $uniqueId, $companyName, $jobRole, $category, $designation, $jobLocation, $jobType,
            $interviewMode, $qualification, $minExperience, $maxExperience, $minSalary, $maxSalary,
            $workingHours, $salaryCtc, $deadline, $status, $jobDescription,
            $applyCode, $applyLink, $applyGuide, $authUser['user_id']
        ]);
        
        logActivity($authUser['user_id'], $authUser['role'], 'Job Posted', "Posted Job $uniqueId: $jobRole at $companyName.");
        sendResponse(true, "Job Posting $uniqueId created successfully!", ['drive_id' => $uniqueId]);
    }
    
    if ($action === 'apply') {
        if ($authUser['role'] !== 'student') {
            sendResponse(false, 'Only students can apply for placement drives.', null, 403);
        }
        
        $driveId = $input['drive_id'] ?? 0;
        $stQ = $db->prepare("SELECT id, cgpa, backlogs, placement_status FROM students WHERE user_id = ?");
        $stQ->execute([$authUser['user_id']]);
        $student = $stQ->fetch();
        
        if (!$student) sendResponse(false, 'Student profile not found.');
        
        $dQ = $db->prepare("SELECT * FROM placement_drives WHERE id = ?");
        $dQ->execute([$driveId]);
        $drive = $dQ->fetch();
        
        if (!$drive) sendResponse(false, 'Placement drive not found.');
        
        $db->prepare("INSERT INTO placement_applications (drive_id, student_id, application_status) VALUES (?, ?, 'applied')")->execute([$driveId, $student['id']]);
        
        logActivity($authUser['user_id'], 'student', 'Drive Applied', "Applied for drive {$drive['drive_id']} ({$drive['company_name']}).");
        sendResponse(true, "Application submitted successfully for {$drive['company_name']}!");
    }
    
    if ($action === 'update_status') {
        if (!in_array($authUser['role'], ['admin', 'staff', 'college'])) {
            sendResponse(false, 'Unauthorized to update application status.', null, 403);
        }
        
        $appId = $input['application_id'] ?? 0;
        $status = $input['status'] ?? 'applied';
        $feedback = trim($input['feedback'] ?? '');
        
        $stmt = $db->prepare("UPDATE placement_applications SET application_status = ?, feedback = ? WHERE id = ?");
        $stmt->execute([$status, $feedback, $appId]);
        
        if ($status === 'selected') {
            $appQ = $db->prepare("SELECT pa.student_id, pd.company_name, pd.salary_ctc FROM placement_applications pa JOIN placement_drives pd ON pa.drive_id = pd.id WHERE pa.id = ?");
            $appQ->execute([$appId]);
            $appData = $appQ->fetch();
            if ($appData) {
                $db->prepare("UPDATE students SET placement_status = 'placed', placed_company = ?, placed_package = ?, placed_date = NOW() WHERE id = ?")->execute([$appData['company_name'], $appData['salary_ctc'], $appData['student_id']]);
            }
        }
        
        sendResponse(true, "Application status updated to: $status");
    }
}
