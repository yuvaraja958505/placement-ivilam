<?php
// Careers Management & Student Skill Mapping API Endpoint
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
    $action = $_GET['action'] ?? '';

    // Action: Get applications/enrolled students for a specific career
    if ($action === 'applications') {
        $careerId = (int)($_GET['career_id'] ?? 0);
        if (!$careerId) {
            sendResponse(false, 'Career ID is required.', null, 400);
        }

        $query = "SELECT sc.id as application_id, sc.match_percentage, sc.status as app_status, sc.mapped_at,
                         s.id as student_id, s.student_id as student_code, s.full_name as student_name, s.email, s.mobile,
                         s.department, s.degree, s.cgpa, s.placement_status,
                         c.college_name, c.college_id as college_code
                  FROM student_careers sc
                  JOIN students s ON sc.student_id = s.id
                  JOIN colleges c ON s.college_id = c.id
                  WHERE sc.career_id = :career_id";
        
        $params = [':career_id' => $careerId];

        // Role Scoping
        if ($authUser['role'] === 'college') {
            $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
            $colQ->execute([$authUser['user_id']]);
            $collegeId = $colQ->fetchColumn();
            $query .= " AND s.college_id = :college_id";
            $params[':college_id'] = $collegeId;
        } else if ($authUser['role'] === 'student') {
            $stQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
            $stQ->execute([$authUser['user_id']]);
            $studentId = $stQ->fetchColumn();
            $query .= " AND sc.student_id = :student_id";
            $params[':student_id'] = $studentId;
        }

        $query .= " ORDER BY sc.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute($params);
        $applications = $stmt->fetchAll();

        sendResponse(true, 'Career applications retrieved successfully', $applications);
        return;
    }

    // Default: List all careers
    $stmt = $db->query("SELECT * FROM careers ORDER BY id DESC");
    $careers = $stmt->fetchAll();

    // Determine College ID for scoping counts
    $collegeId = null;
    if ($authUser['role'] === 'college') {
        $colQ = $db->prepare("SELECT id FROM colleges WHERE user_id = ?");
        $colQ->execute([$authUser['user_id']]);
        $collegeId = $colQ->fetchColumn();
    }

    // Determine Student ID for enrollment status
    $studentId = null;
    $mySkills = '';
    $enrolledCareerIds = [];
    if ($authUser['role'] === 'student') {
        $stQ = $db->prepare("SELECT id, technical_skills FROM students WHERE user_id = ?");
        $stQ->execute([$authUser['user_id']]);
        $stData = $stQ->fetch();
        if ($stData) {
            $studentId = $stData['id'];
            $mySkills = strtolower($stData['technical_skills'] ?: '');

            $enrStmt = $db->prepare("SELECT career_id FROM student_careers WHERE student_id = ? AND status = 'enrolled'");
            $enrStmt->execute([$studentId]);
            $enrolledCareerIds = $enrStmt->fetchAll(PDO::FETCH_COLUMN);
        }
    }

    $skillArray = array_filter(array_map('trim', explode(',', $mySkills)));

    foreach ($careers as &$car) {
        // Compute total enrolled count per career
        if ($collegeId) {
            $cntStmt = $db->prepare("SELECT COUNT(*) FROM student_careers sc JOIN students s ON sc.student_id = s.id WHERE sc.career_id = ? AND s.college_id = ? AND sc.status = 'enrolled'");
            $cntStmt->execute([$car['id'], $collegeId]);
        } else {
            $cntStmt = $db->prepare("SELECT COUNT(*) FROM student_careers WHERE career_id = ? AND status = 'enrolled'");
            $cntStmt->execute([$car['id']]);
        }
        $car['enrolled_count'] = (int)$cntStmt->fetchColumn();

        // Calculate skill match and enrollment status for students
        if ($authUser['role'] === 'student') {
            $car['is_enrolled'] = in_array($car['id'], $enrolledCareerIds);
            
            $requiredSkills = array_filter(array_map('trim', explode(',', strtolower($car['required_skills']))));
            $matchedCount = 0;
            foreach ($requiredSkills as $reqSkill) {
                foreach ($skillArray as $mySk) {
                    if (strpos($reqSkill, $mySk) !== false || strpos($mySk, $reqSkill) !== false) {
                        $matchedCount++;
                        break;
                    }
                }
            }
            $totalReq = count($requiredSkills) ?: 1;
            $matchPct = round(($matchedCount / $totalReq) * 100);
            $car['match_percentage'] = min(98, max(50, $matchPct));
        }
    }

    sendResponse(true, 'Careers list retrieved', $careers);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $action = $input['action'] ?? 'create';

    if ($action === 'enroll') {
        if ($authUser['role'] !== 'student') {
            sendResponse(false, 'Only students can apply/enroll for career pathways.', null, 403);
        }

        $careerId = (int)($input['career_id'] ?? 0);
        if (!$careerId) {
            sendResponse(false, 'Career ID is required.');
        }

        $stQ = $db->prepare("SELECT id, student_id, full_name, technical_skills FROM students WHERE user_id = ?");
        $stQ->execute([$authUser['user_id']]);
        $student = $stQ->fetch();

        if (!$student) {
            sendResponse(false, 'Student profile not found.', null, 404);
        }

        // Calculate match percentage
        $carQ = $db->prepare("SELECT title, required_skills FROM careers WHERE id = ?");
        $carQ->execute([$careerId]);
        $career = $carQ->fetch();

        if (!$career) {
            sendResponse(false, 'Career pathway not found.', null, 404);
        }

        $mySkills = strtolower($student['technical_skills'] ?: '');
        $skillArray = array_filter(array_map('trim', explode(',', $mySkills)));
        $requiredSkills = array_filter(array_map('trim', explode(',', strtolower($career['required_skills']))));
        $matchedCount = 0;
        foreach ($requiredSkills as $reqSkill) {
            foreach ($skillArray as $mySk) {
                if (strpos($reqSkill, $mySk) !== false || strpos($mySk, $reqSkill) !== false) {
                    $matchedCount++;
                    break;
                }
            }
        }
        $totalReq = count($requiredSkills) ?: 1;
        $matchPct = min(98, max(50, round(($matchedCount / $totalReq) * 100)));

        // Check if record exists
        $checkStmt = $db->prepare("SELECT id FROM student_careers WHERE student_id = ? AND career_id = ?");
        $checkStmt->execute([$student['id'], $careerId]);
        $existing = $checkStmt->fetchColumn();

        if ($existing) {
            $stmt = $db->prepare("UPDATE student_careers SET status = 'enrolled', match_percentage = ?, mapped_at = NOW() WHERE id = ?");
            $stmt->execute([$matchPct, $existing]);
        } else {
            $stmt = $db->prepare("INSERT INTO student_careers (student_id, career_id, match_percentage, status) VALUES (?, ?, ?, 'enrolled')");
            $stmt->execute([$student['id'], $careerId, $matchPct]);
        }

        logActivity($authUser['user_id'], 'student', 'Career Applied', "Student {$student['student_id']} ({$student['full_name']}) applied for Career Pathway {$career['title']}.");

        sendResponse(true, "Successfully applied for Career Pathway: {$career['title']}!");
    }

    if ($action === 'unenroll') {
        if ($authUser['role'] !== 'student') {
            sendResponse(false, 'Only students can withdraw career applications.', null, 403);
        }

        $careerId = (int)($input['career_id'] ?? 0);
        $stQ = $db->prepare("SELECT id FROM students WHERE user_id = ?");
        $stQ->execute([$authUser['user_id']]);
        $studentId = $stQ->fetchColumn();

        $stmt = $db->prepare("DELETE FROM student_careers WHERE student_id = ? AND career_id = ?");
        $stmt->execute([$studentId, $careerId]);

        sendResponse(true, "Career application withdrawn successfully.");
    }
    
    if ($action === 'create') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Only Admin and Staff can add new career paths.', null, 403);
        }
        
        $title = trim($input['title'] ?? '');
        $requiredSkills = trim($input['required_skills'] ?? '');
        $eligibility = trim($input['eligibility'] ?? '');
        $minSalary = trim($input['min_salary'] ?? '');
        $maxSalary = trim($input['max_salary'] ?? '');
        
        if (empty($title) || empty($requiredSkills)) {
            sendResponse(false, 'Title and Required Skills are required.');
        }
        
        $uniqueId = generateUniqueId('CAR', 'careers', 'career_id');
        
        $stmt = $db->prepare("INSERT INTO careers (career_id, title, category, description, required_skills, eligibility, min_salary, max_salary, job_roles, recommended_courses) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $uniqueId, $title, $input['category'] ?? 'IT', $input['description'] ?? '', $requiredSkills,
            $eligibility, $minSalary, $maxSalary, $input['job_roles'] ?? '', $input['recommended_courses'] ?? ''
        ]);
        
        logActivity($authUser['user_id'], $authUser['role'], 'Career Created', "Created Career $uniqueId ($title).");
        sendResponse(true, "Career path $uniqueId created successfully", ['career_id' => $uniqueId]);
    }

    if ($action === 'update') {
        if (!in_array($authUser['role'], ['admin', 'staff'])) {
            sendResponse(false, 'Unauthorized to edit career paths.', null, 403);
        }
        
        $id = $input['id'] ?? 0;
        $title = trim($input['title'] ?? '');
        $requiredSkills = trim($input['required_skills'] ?? '');
        
        if (!$id || empty($title) || empty($requiredSkills)) {
            sendResponse(false, 'ID, Title, and Required Skills are required.');
        }

        $stmt = $db->prepare("UPDATE careers SET title = ?, category = ?, description = ?, required_skills = ?, eligibility = ?, min_salary = ?, max_salary = ?, job_roles = ?, recommended_courses = ? WHERE id = ?");
        $stmt->execute([
            $title, $input['category'] ?? 'IT', $input['description'] ?? '', $requiredSkills,
            $input['eligibility'] ?? '', $input['min_salary'] ?? '', $input['max_salary'] ?? '',
            $input['job_roles'] ?? '', $input['recommended_courses'] ?? '', $id
        ]);
        
        logActivity($authUser['user_id'], $authUser['role'], 'Career Updated', "Updated Career ID $id ($title).");
        sendResponse(true, "Career path updated successfully.");
    }

    if ($action === 'delete') {
        if ($authUser['role'] !== 'admin') {
            sendResponse(false, 'Only Admin can delete career paths.', null, 403);
        }
        
        $id = $input['id'] ?? 0;
        if (!$id) sendResponse(false, 'Invalid career ID.');

        $stmt = $db->prepare("DELETE FROM careers WHERE id = ?");
        $stmt->execute([$id]);

        logActivity($authUser['user_id'], 'admin', 'Career Deleted', "Deleted Career ID $id.");
        sendResponse(true, "Career path deleted successfully.");
    }
}
