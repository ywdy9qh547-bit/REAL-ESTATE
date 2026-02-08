<?php
require_once __DIR__ . '/../config/database.php';

class Maintenance {
    private $conn;
    private $table = 'maintenance_requests';
    
    public $request_id;
    public $property_id;
    public $tenant_id;
    public $title;
    public $description;
    public $priority;
    public $status;
    public $assigned_to;
    
    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }
    
    // Create maintenance request
    public function create() {
        $query = "INSERT INTO " . $this->table . " 
                  SET property_id = :property_id,
                      tenant_id = :tenant_id,
                      title = :title,
                      description = :description,
                      request_date = :request_date,
                      priority = :priority,
                      status = :status";
        
        $stmt = $this->conn->prepare($query);
        
        $stmt->bindParam(':property_id', $this->property_id);
        $stmt->bindParam(':tenant_id', $this->tenant_id);
        $stmt->bindParam(':title', $this->title);
        $stmt->bindParam(':description', $this->description);
        $stmt->bindParam(':priority', $this->priority);
        $stmt->bindParam(':status', $this->status);
        
        if ($stmt->execute()) {
            $this->request_id = $this->conn->lastInsertId();
            return true;
        }
        return false;
    }
    
    // Get all maintenance requests
    public function getAll($filters = []) {
        $query = "SELECT m.*, 
                  p.property_name, p.address,
                  t.full_name as tenant_name, t.phone as tenant_phone,
                  a.full_name as assigned_to_name
                  FROM " . $this->table . " m
                  JOIN properties p ON m.property_id = p.property_id
                  JOIN users t ON m.tenant_id = t.user_id
                  LEFT JOIN users a ON m.assigned_to = a.user_id
                  WHERE 1=1";
        
        $params = [];
        
        if (!empty($filters['status'])) {
            $query .= " AND m.status = :status";
            $params[':status'] = $filters['status'];
        }
        
        if (!empty($filters['priority'])) {
            $query .= " AND m.priority = :priority";
            $params[':priority'] = $filters['priority'];
        }
        
        if (!empty($filters['property_id'])) {
            $query .= " AND m.property_id = :property_id";
            $params[':property_id'] = $filters['property_id'];
        }
        
        if (!empty($filters['tenant_id'])) {
            $query .= " AND m.tenant_id = :tenant_id";
            $params[':tenant_id'] = $filters['tenant_id'];
        }
        
        $query .= " ORDER BY 
                  CASE m.priority 
                    WHEN 'emergency' THEN 1
                    WHEN 'high' THEN 2
                    WHEN 'medium' THEN 3
                    WHEN 'low' THEN 4
                  END,
                  m.request_date DESC";
        
        $stmt = $this->conn->prepare($query);
        
        foreach ($params as $key => $value) {
            $stmt->bindParam($key, $value);
        }
        
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Update request status
    public function updateStatus($request_id, $status, $assigned_to = null, $completion_date = null) {
        $query = "UPDATE " . $this->table . " 
                  SET status = :status";
        
        if ($assigned_to) {
            $query .= ", assigned_to = :assigned_to";
        }
        
        if ($completion_date) {
            $query .= ", completion_date = :completion_date";
        }
        
        $query .= " WHERE request_id = :request_id";
        
        $stmt = $this->conn->prepare($query);
        
        $stmt->bindParam(':status', $status);
        $stmt->bindParam(':request_id', $request_id);
        
        if ($assigned_to) {
            $stmt->bindParam(':assigned_to', $assigned_to);
        }
        
        if ($completion_date) {
            $stmt->bindParam(':completion_date', $completion_date);
        }
        
        return $stmt->execute();
    }
    
    // Get request statistics
    public function getStatistics() {
        $query = "SELECT 
                  COUNT(*) as total_requests,
                  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                  SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
                  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                  SUM(CASE WHEN priority = 'emergency' THEN 1 ELSE 0 END) as emergency,
                  SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high
                  FROM " . $this->table;
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}
?>