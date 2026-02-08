<?php
// In /backend/models/Property.php

class Property {
    private $conn;
    private $table = 'properties';
    
    // ADD THIS PROPERTY
    public $created_by; // ← ADD THIS LINE
    
    public $property_id;
    public $property_name;
    public $description;
    public $property_type;
    public $address;
    public $city;
    public $neighborhood;
    public $bedrooms;
    public $bathrooms;
    public $square_feet;
    public $year_built;
    public $rent_amount;
    public $deposit_amount;
    public $status;
    public $owner_id;
    public $agent_id;
    public $featured_image;
    // public $created_by; // MOVE THIS LINE UP
    
    // ... rest of the code ...
    
    // In the create() method, fix line 71:
    public function create() {
        $query = "INSERT INTO " . $this->table . " 
                  SET property_name = :property_name,
                      description = :description,
                      property_type = :property_type,
                      address = :address,
                      city = :city,
                      neighborhood = :neighborhood,
                      bedrooms = :bedrooms,
                      bathrooms = :bathrooms,
                      square_feet = :square_feet,
                      year_built = :year_built,
                      rent_amount = :rent_amount,
                      deposit_amount = :deposit_amount,
                      status = :status,
                      owner_id = :owner_id,
                      agent_id = :agent_id,
                      featured_image = :featured_image,
                      created_by = :created_by"; // ← THIS LINE SHOULD EXIST
        
        $stmt = $this->conn->prepare($query);
        
        // ... bind parameters ...
        
        $stmt->bindParam(':created_by', $this->created_by); // ← FIXED LINE 71
        
        if ($stmt->execute()) {
            $this->property_id = $this->conn->lastInsertId();
            return true;
        }
        return false;
    }
}
?>