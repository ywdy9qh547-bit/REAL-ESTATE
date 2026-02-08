<?php
require_once __DIR__ . '/../config/database.php';

class User {
    private $conn;
    private $table = 'users';
    
    public $user_id;
    public $username;
    public $email;
    public $password_hash;
    public $full_name;
    public $phone;
    public $user_type;
    public $profile_image;
    public $is_active;
    
    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }
    
    // Register new user
    public function register() {
        $query = "INSERT INTO " . $this->table . " 
                  SET username = :username, 
                      email = :email, 
                      password_hash = :password_hash,
                      full_name = :full_name,
                      phone = :phone,
                      user_type = :user_type";
        
        $stmt = $this->conn->prepare($query);
        
        // Sanitize and bind
        $this->username = htmlspecialchars(strip_tags($this->username));
        $this->email = htmlspecialchars(strip_tags($this->email));
        $this->full_name = htmlspecialchars(strip_tags($this->full_name));
        $this->phone = htmlspecialchars(strip_tags($this->phone));
        
        $stmt->bindParam(':username', $this->username);
        $stmt->bindParam(':email', $this->email);
        $stmt->bindParam(':password_hash', $this->password_hash);
        $stmt->bindParam(':full_name', $this->full_name);
        $stmt->bindParam(':phone', $this->phone);
        $stmt->bindParam(':user_type', $this->user_type);
        
        if ($stmt->execute()) {
            $this->user_id = $this->conn->lastInsertId();
            return true;
        }
        return false;
    }
    
    // Login user
    public function login($username, $password) {
        $query = "SELECT * FROM " . $this->table . " 
                  WHERE username = :username OR email = :username 
                  LIMIT 1";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->execute();
        
        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (password_verify($password, $row['password_hash'])) {
                // Update user properties
                $this->user_id = $row['user_id'];
                $this->username = $row['username'];
                $this->email = $row['email'];
                $this->full_name = $row['full_name'];
                $this->user_type = $row['user_type'];
                
                return $row;
            }
        }
        return false;
    }
    
    // Get user by ID
    public function getUserById($id) {
        $query = "SELECT user_id, username, email, full_name, phone, user_type, created_at 
                  FROM " . $this->table . " 
                  WHERE user_id = :id";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    // Check if username exists
    public function usernameExists($username) {
        $query = "SELECT user_id FROM " . $this->table . " 
                  WHERE username = :username";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->execute();
        
        return $stmt->rowCount() > 0;
    }
    
    // Check if email exists
    public function emailExists($email) {
        $query = "SELECT user_id FROM " . $this->table . " 
                  WHERE email = :email";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->execute();
        
        return $stmt->rowCount() > 0;
    }
    
    // Get all users
    public function getAllUsers($type = null) {
        $query = "SELECT user_id, username, email, full_name, phone, user_type, created_at 
                  FROM " . $this->table . " 
                  WHERE is_active = 1";
        
        if ($type) {
            $query .= " AND user_type = :type";
        }
        
        $query .= " ORDER BY created_at DESC";
        
        $stmt = $this->conn->prepare($query);
        
        if ($type) {
            $stmt->bindParam(':type', $type);
        }
        
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Update user profile
    public function updateProfile($data) {
        $query = "UPDATE " . $this->table . " 
                  SET full_name = :full_name,
                      phone = :phone,
                      profile_image = :profile_image
                  WHERE user_id = :user_id";
        
        $stmt = $this->conn->prepare($query);
        
        $stmt->bindParam(':full_name', $data['full_name']);
        $stmt->bindParam(':phone', $data['phone']);
        $stmt->bindParam(':profile_image', $data['profile_image']);
        $stmt->bindParam(':user_id', $this->user_id);
        
        return $stmt->execute();
    }
}
?>