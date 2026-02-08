<?php
require_once __DIR__ . '/../utils/Validator.php';

class ValidationMiddleware {
    public static function validateRegister($data) {
        $errors = [];
        
        // Required fields
        $required = ['username', 'email', 'password', 'full_name', 'user_type'];
        $required_errors = Validator::validateRequired($required, $data);
        $errors = array_merge($errors, $required_errors);
        
        // Email validation
        if (!empty($data['email']) && !Validator::validateEmail($data['email'])) {
            $errors[] = "Invalid email format";
        }
        
        // Password validation
        if (!empty($data['password']) && !Validator::validatePassword($data['password'])) {
            $errors[] = "Password must be at least 8 characters with uppercase, lowercase and number";
        }
        
        // Phone validation (if provided)
        if (!empty($data['phone']) && !Validator::validatePhone($data['phone'])) {
            $errors[] = "Invalid phone number format";
        }
        
        return $errors;
    }
    
    public static function validateProperty($data) {
        $errors = [];
        
        $required = ['property_name', 'property_type', 'address', 'city', 'rent_amount'];
        $required_errors = Validator::validateRequired($required, $data);
        $errors = array_merge($errors, $required_errors);
        
        if (!empty($data['rent_amount']) && !Validator::validateAmount($data['rent_amount'])) {
            $errors[] = "Rent amount must be a positive number";
        }
        
        if (!empty($data['deposit_amount']) && !Validator::validateAmount($data['deposit_amount'])) {
            $errors[] = "Deposit amount must be a positive number";
        }
        
        return $errors;
    }
    
    public static function validateLease($data) {
        $errors = [];
        
        $required = ['property_id', 'tenant_id', 'start_date', 'end_date', 'monthly_rent'];
        $required_errors = Validator::validateRequired($required, $data);
        $errors = array_merge($errors, $required_errors);
        
        if (!empty($data['start_date']) && !empty($data['end_date'])) {
            if (!Validator::validateDate($data['start_date']) || !Validator::validateDate($data['end_date'])) {
                $errors[] = "Invalid date format. Use YYYY-MM-DD";
            } else if (strtotime($data['start_date']) >= strtotime($data['end_date'])) {
                $errors[] = "End date must be after start date";
            }
        }
        
        if (!empty($data['monthly_rent']) && !Validator::validateAmount($data['monthly_rent'])) {
            $errors[] = "Monthly rent must be a positive number";
        }
        
        return $errors;
    }
    
    public static function validatePayment($data) {
        $errors = [];
        
        $required = ['lease_id', 'tenant_id', 'property_id', 'amount', 'payment_date'];
        $required_errors = Validator::validateRequired($required, $data);
        $errors = array_merge($errors, $required_errors);
        
        if (!empty($data['amount']) && !Validator::validateAmount($data['amount'])) {
            $errors[] = "Payment amount must be a positive number";
        }
        
        if (!empty($data['payment_date']) && !Validator::validateDate($data['payment_date'])) {
            $errors[] = "Invalid payment date format";
        }
        
        return $errors;
    }
}
?>