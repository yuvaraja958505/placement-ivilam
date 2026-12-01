<?php
// PDO Database Connection with Live Hostinger Auto-Detection
class Database {
    private static $host = 'localhost';
    private static $db_name = 'placement_ivilam';
    private static $username = 'root';
    private static $password = '';
    private static $conn = null;

    public static function getConnection() {
        if (self::$conn === null) {
            $httpHost = $_SERVER['HTTP_HOST'] ?? '';
            $serverName = $_SERVER['SERVER_NAME'] ?? '';
            
            // Auto-detect Hostinger Live Environment (coral-manatee-625719.hostingersite.com)
            if (
                strpos($httpHost, 'hostingersite.com') !== false || 
                strpos($serverName, 'hostingersite.com') !== false ||
                file_exists(__DIR__ . '/.is_production')
            ) {
                self::$db_name = 'u910074219_ivilam_place';
                self::$username = 'u910074219_ivilam_place';
                self::$password = 'Techinta@2026';
            }

            try {
                self::$conn = new PDO(
                    "mysql:host=" . self::$host . ";dbname=" . self::$db_name . ";charset=utf8mb4",
                    self::$username,
                    self::$password,
                    [
                        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                        PDO::ATTR_EMULATE_PREPARES => false
                    ]
                );
            } catch(PDOException $exception) {
                header('Content-Type: application/json');
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Database Connection Error: ' . $exception->getMessage()
                ]);
                exit;
            }
        }
        return self::$conn;
    }
}
