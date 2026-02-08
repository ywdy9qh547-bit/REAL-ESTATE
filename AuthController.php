<?php

class AuthController {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    // Login function
    public function login($email, $password) {
        try {
            // Sanitize inputs
            $email = htmlspecialchars(strip_tags($email));
            $password = htmlspecialchars(strip_tags($password));
            
            // Query to check user
            $query = "SELECT id, full_name, email, password, role FROM users WHERE email = :email";
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(":email", $email);
            $stmt->execute();
            
            if ($stmt->rowCount() > 0) {
                $row = $stmt->fetch(PDO::FETCH_ASSOC);
                
                // Verify password
                if (password_verify($password, $row['password'])) {
                    // Start session
                    session_start();
                    $_SESSION['user_id'] = $row['id'];
                    $_SESSION['user_name'] = $row['full_name'];
                    $_SESSION['user_email'] = $row['email'];
                    $_SESSION['user_role'] = $row['role'];
                    
                    return [
                        'status' => 'success',
                        'message' => 'Login successful',
                        'user' => [
                            'id' => $row['id'],
                            'name' => $row['full_name'],
                            'email' => $row['email'],
                            'role' => $row['role']
                        ]
                    ];
                }
            }
            
            return [
                'status' => 'error',
                'message' => 'Invalid email or password'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Register function
    public function register($full_name, $email, $password, $phone = null) {
        try {
            // Sanitize inputs
            $full_name = htmlspecialchars(strip_tags($full_name));
            $email = htmlspecialchars(strip_tags($email));
            $phone = htmlspecialchars(strip_tags($phone));
            
            // Check if user exists
            $checkQuery = "SELECT id FROM users WHERE email = :email";
            $checkStmt = $this->db->prepare($checkQuery);
            $checkStmt->bindParam(":email", $email);
            $checkStmt->execute();
            
            if ($checkStmt->rowCount() > 0) {
                return [
                    'status' => 'error',
                    'message' => 'Email already registered'
                ];
            }
            
            // Hash password
            $hashed_password = password_hash($password, PASSWORD_DEFAULT);
            
            // Insert new user
            $query = "INSERT INTO users (full_name, email, password, phone, role, created_at) 
                     VALUES (:full_name, :email, :password, :phone, 'user', NOW())";
            
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(":full_name", $full_name);
            $stmt->bindParam(":email", $email);
            $stmt->bindParam(":password", $hashed_password);
            $stmt->bindParam(":phone", $phone);
            
            if ($stmt->execute()) {
                return [
                    'status' => 'success',
                    'message' => 'Registration successful',
                    'user_id' => $this->db->lastInsertId()
                ];
            }
            
            return [
                'status' => 'error',
                'message' => 'Registration failed'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Logout function
    public function logout() {
        session_start();
        session_unset();
        session_destroy();
        
        return [
            'status' => 'success',
            'message' => 'Logged out successfully'
        ];
    }
    
    // Check if user is logged in
    public function isLoggedIn() {
        session_start();
        return isset($_SESSION['user_id']);
    }
    
    // Get current user
    public function getCurrentUser() {
        session_start();
        if (isset($_SESSION['user_id'])) {
            return [
                'id' => $_SESSION['user_id'],
                'name' => $_SESSION['user_name'],
                'email' => $_SESSION['user_email'],
                'role' => $_SESSION['user_role']
            ];
        }
        return null;
    }
}
?>