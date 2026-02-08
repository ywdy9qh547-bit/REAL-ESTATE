// Authentication JavaScript
const API_BASE_URL = 'http://localhost/real-estate-system/backend/api';

// Check if user is logged in
function isLoggedIn() {
    const user = localStorage.getItem('user');
    return user !== null;
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        return JSON.parse(userStr);
    }
    return null;
}

// Redirect to login if not authenticated
function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Redirect to dashboard if already logged in
function redirectIfLoggedIn() {
    if (isLoggedIn()) {
        window.location.href = 'dashboard.html';
    }
}

// Login function
async function login(username, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            // Store user data in localStorage
            localStorage.setItem('user', JSON.stringify(data.data));
            localStorage.setItem('token', 'logged_in'); // In real app, use JWT token
            
            // Redirect to dashboard
            window.location.href = 'dashboard.html';
            return { success: true, message: 'Login successful' };
        } else {
            return { success: false, message: data.message || 'Login failed' };
        }
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, message: 'Network error occurred' };
    }
}

// Register function
async function register(userData) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            // Auto login after registration
            const loginResult = await login(userData.username, userData.password);
            return loginResult;
        } else {
            return { success: false, message: data.message || 'Registration failed' };
        }
    } catch (error) {
        console.error('Registration error:', error);
        return { success: false, message: 'Network error occurred' };
    }
}

// Logout function
function logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = 'login.html';
}

// Validate registration form
function validateRegisterForm(formData) {
    const errors = [];
    
    if (!formData.username || formData.username.length < 3) {
        errors.push('Username must be at least 3 characters');
    }
    
    if (!formData.email || !isValidEmail(formData.email)) {
        errors.push('Please enter a valid email address');
    }
    
    if (!formData.password || formData.password.length < 8) {
        errors.push('Password must be at least 8 characters');
    }
    
    if (formData.password !== formData.confirm_password) {
        errors.push('Passwords do not match');
    }
    
    if (!formData.full_name || formData.full_name.length < 2) {
        errors.push('Please enter your full name');
    }
    
    return errors;
}

// Validate login form
function validateLoginForm(formData) {
    const errors = [];
    
    if (!formData.username) {
        errors.push('Username is required');
    }
    
    if (!formData.password) {
        errors.push('Password is required');
    }
    
    return errors;
}

// Email validation helper
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    } else {
        alert(message);
    }
}

// Show success message
function showSuccess(message) {
    const successDiv = document.getElementById('success-message');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 5000);
    } else {
        alert(message);
    }
}

// Login form handler
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        redirectIfLoggedIn();
        
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            const formData = { username, password };
            const errors = validateLoginForm(formData);
            
            if (errors.length > 0) {
                showError(errors[0]);
                return;
            }
            
            // Show loading state
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Logging in...';
            submitBtn.disabled = true;
            
            const result = await login(username, password);
            
            // Restore button state
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            
            if (!result.success) {
                showError(result.message);
            }
        });
    }
    
    // Registration form handler
    const registerForm = document.getElementById('registerForm');
    
    if (registerForm) {
        redirectIfLoggedIn();
        
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = {
                username: document.getElementById('username').value,
                email: document.getElementById('email').value,
                password: document.getElementById('password').value,
                confirm_password: document.getElementById('confirm_password').value,
                full_name: document.getElementById('full_name').value,
                phone: document.getElementById('phone').value,
                user_type: document.getElementById('user_type').value
            };
            
            const errors = validateRegisterForm(formData);
            
            if (errors.length > 0) {
                showError(errors[0]);
                return;
            }
            
            // Show loading state
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Registering...';
            submitBtn.disabled = true;
            
            // Remove confirm_password from data sent to server
            delete formData.confirm_password;
            
            const result = await register(formData);
            
            // Restore button state
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            
            if (!result.success) {
                showError(result.message);
            }
        });
    }
    
    // Logout button handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
    
    // Update user info in header
    updateUserInfo();
});

// Update user information in the header
function updateUserInfo() {
    const user = getCurrentUser();
    
    if (user) {
        const userInfoElements = document.querySelectorAll('.user-info');
        userInfoElements.forEach(element => {
            element.textContent = user.full_name || user.username;
        });
        
        const userRoleElements = document.querySelectorAll('.user-role');
        userRoleElements.forEach(element => {
            element.textContent = user.user_type;
        });
    }
}