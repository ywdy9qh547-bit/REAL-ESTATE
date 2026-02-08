<?php
require_once __DIR__ . '/../config/database.php';

class Payment {
    private $conn;
    private $table = 'payments';
    
    // Properties
    public $payment_id;
    public $lease_id;
    public $tenant_id;
    public $property_id;
    public $amount;
    public $payment_date;
    public $due_date;
    public $payment_method;
    public $payment_status;
    public $receipt_number;
    public $notes;
    public $received_by; // ADD THIS PROPERTY
    
    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }
    
    // Create new payment
    public function create() {
        $query = "INSERT INTO " . $this->table . " 
                  SET lease_id = :lease_id,
                      tenant_id = :tenant_id,
                      property_id = :property_id,
                      amount = :amount,
                      payment_date = :payment_date,
                      due_date = :due_date,
                      payment_method = :payment_method,
                      payment_status = :payment_status,
                      receipt_number = :receipt_number,
                      notes = :notes,
                      received_by = :received_by";
        
        $stmt = $this->conn->prepare($query);
        
        // Bind parameters
        $stmt->bindParam(':lease_id', $this->lease_id);
        $stmt->bindParam(':tenant_id', $this->tenant_id);
        $stmt->bindParam(':property_id', $this->property_id);
        $stmt->bindParam(':amount', $this->amount);
        $stmt->bindParam(':payment_date', $this->payment_date);
        $stmt->bindParam(':due_date', $this->due_date);
        $stmt->bindParam(':payment_method', $this->payment_method);
        $stmt->bindParam(':payment_status', $this->payment_status);
        $stmt->bindParam(':receipt_number', $this->receipt_number);
        $stmt->bindParam(':notes', $this->notes);
        $stmt->bindParam(':received_by', $this->received_by);
        
        if ($stmt->execute()) {
            $this->payment_id = $this->conn->lastInsertId();
            return true;
        }
        return false;
    }
    
    // Get all payments
    public function getAll($filters = []) {
        $query = "SELECT p.*, 
                  pr.property_name, pr.address,
                  t.full_name as tenant_name,
                  l.monthly_rent,
                  u.full_name as received_by_name
                  FROM " . $this->table . " p
                  JOIN properties pr ON p.property_id = pr.property_id
                  JOIN users t ON p.tenant_id = t.user_id
                  JOIN leases l ON p.lease_id = l.lease_id
                  LEFT JOIN users u ON p.received_by = u.user_id
                  WHERE 1=1";
        
        $params = [];
        
        if (!empty($filters['tenant_id'])) {
            $query .= " AND p.tenant_id = :tenant_id";
            $params[':tenant_id'] = $filters['tenant_id'];
        }
        
        if (!empty($filters['property_id'])) {
            $query .= " AND p.property_id = :property_id";
            $params[':property_id'] = $filters['property_id'];
        }
        
        if (!empty($filters['payment_status'])) {
            $query .= " AND p.payment_status = :payment_status";
            $params[':payment_status'] = $filters['payment_status'];
        }
        
        if (!empty($filters['month'])) {
            $query .= " AND MONTH(p.payment_date) = :month";
            $params[':month'] = $filters['month'];
        }
        
        if (!empty($filters['year'])) {
            $query .= " AND YEAR(p.payment_date) = :year";
            $params[':year'] = $filters['year'];
        }
        
        $query .= " ORDER BY p.payment_date DESC";
        
        $stmt = $this->conn->prepare($query);
        
        foreach ($params as $key => $value) {
            $stmt->bindParam($key, $value);
        }
        
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Get payment by ID
    public function getById($id) {
        $query = "SELECT p.*, 
                  pr.property_name, pr.address,
                  t.full_name as tenant_name,
                  l.monthly_rent,
                  u.full_name as received_by_name
                  FROM " . $this->table . " p
                  JOIN properties pr ON p.property_id = pr.property_id
                  JOIN users t ON p.tenant_id = t.user_id
                  JOIN leases l ON p.lease_id = l.lease_id
                  LEFT JOIN users u ON p.received_by = u.user_id
                  WHERE p.payment_id = :id";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    // Get payment summary
    public function getSummary($month = null, $year = null) {
        $query = "SELECT 
                  SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END) as total_paid,
                  SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END) as total_pending,
                  SUM(CASE WHEN payment_status = 'overdue' THEN amount ELSE 0 END) as total_overdue,
                  COUNT(*) as total_payments
                  FROM " . $this->table;
        
        $params = [];
        
        if ($month && $year) {
            $query .= " WHERE MONTH(payment_date) = :month AND YEAR(payment_date) = :year";
            $params[':month'] = $month;
            $params[':year'] = $year;
        }
        
        $stmt = $this->conn->prepare($query);
        
        foreach ($params as $key => $value) {
            $stmt->bindParam($key, $value);
        }
        
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    // Get overdue payments
    public function getOverduePayments() {
        $query = "SELECT p.*, 
                  pr.property_name, t.full_name as tenant_name
                  FROM " . $this->table . " p
                  JOIN properties pr ON p.property_id = pr.property_id
                  JOIN users t ON p.tenant_id = t.user_id
                  WHERE p.payment_status = 'overdue'
                  OR (p.payment_status = 'pending' AND p.due_date < CURDATE())
                  ORDER BY p.due_date ASC";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Get tenant payment history
    public function getTenantHistory($tenant_id) {
        $query = "SELECT p.*, pr.property_name
                  FROM " . $this->table . " p
                  JOIN properties pr ON p.property_id = pr.property_id
                  WHERE p.tenant_id = :tenant_id
                  ORDER BY p.payment_date DESC";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':tenant_id', $tenant_id);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Update payment status
    public function updateStatus($id, $status) {
        $query = "UPDATE " . $this->table . " 
                  SET payment_status = :status 
                  WHERE payment_id = :id";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':status', $status);
        $stmt->bindParam(':id', $id);
        
        return $stmt->execute();
    }
    
    // Generate receipt number
    public function generateReceiptNumber() {
        return 'RCT-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
    }
}
?>