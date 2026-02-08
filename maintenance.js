// maintenance.js

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    checkAuthStatus();
    
    // Initialize maintenance system
    initializeMaintenance();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load maintenance requests
    loadMaintenanceRequests();
});

// Check authentication status
function checkAuthStatus() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (!token || !user) {
        // User not logged in, redirect to login
        window.location.href = 'login.html';
        return;
    }
    
    // Update UI with user info if needed
    updateUserInfo(user);
}

// Update user info in UI
function updateUserInfo(user) {
    // You can update UI elements with user info if needed
    console.log('Logged in as:', user);
}

// Initialize maintenance system
function initializeMaintenance() {
    // Set current date for forms
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('requestDate').value = today;
}

// Setup event listeners
function setupEventListeners() {
    // New Request Button
    const newRequestBtn = document.getElementById('newRequestBtn');
    if (newRequestBtn) {
        newRequestBtn.addEventListener('click', showNewRequestModal);
    }
    
    // Search input
    const searchInput = document.getElementById('searchMaintenance');
    if (searchInput) {
        searchInput.addEventListener('input', filterRequests);
    }
    
    // Status filter
    const statusFilter = document.getElementById('maintenanceStatus');
    if (statusFilter) {
        statusFilter.addEventListener('change', filterRequests);
    }
    
    // Priority filter
    const priorityFilter = document.getElementById('maintenancePriority');
    if (priorityFilter) {
        priorityFilter.addEventListener('change', filterRequests);
    }
    
    // Close modal buttons
    const closeButtons = document.querySelectorAll('.close-modal');
    closeButtons.forEach(button => {
        button.addEventListener('click', closeAllModals);
    });
    
    // Maintenance form submission
    const maintenanceForm = document.getElementById('maintenanceForm');
    if (maintenanceForm) {
        maintenanceForm.addEventListener('submit', handleNewRequest);
    }
    
    // Click outside modal to close
    window.addEventListener('click', function(event) {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
    
    // Load properties for dropdown
    loadPropertiesForDropdown();
}

// Show new request modal
function showNewRequestModal() {
    const modal = document.getElementById('newRequestModal');
    if (modal) {
        modal.classList.add('active');
    }
}

// Close all modals
function closeAllModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.classList.remove('active');
    });
    
    // Reset form
    const form = document.getElementById('maintenanceForm');
    if (form) {
        form.reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('requestDate').value = today;
    }
}

// Load maintenance requests
async function loadMaintenanceRequests() {
    try {
        const token = localStorage.getItem('token');
        
        // Show loading state
        const requestsGrid = document.getElementById('requestsGrid');
        if (requestsGrid) {
            requestsGrid.innerHTML = '<div class="loading">Loading maintenance requests...</div>';
        }
        
        // Fetch requests from API
        const response = await fetch('http://localhost/REALESTATE/api/maintenance.php', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load maintenance requests');
        }
        
        const data = await response.json();
        
        if (data.status === 'success') {
            displayMaintenanceRequests(data.requests);
            updateStats(data.requests);
        } else {
            throw new Error(data.message || 'Failed to load requests');
        }
        
    } catch (error) {
        console.error('Error loading maintenance requests:', error);
        displayErrorMessage('Failed to load maintenance requests. Please try again.');
    }
}

// Display maintenance requests
function displayMaintenanceRequests(requests) {
    const requestsGrid = document.getElementById('requestsGrid');
    
    if (!requestsGrid) return;
    
    if (!requests || requests.length === 0) {
        requestsGrid.innerHTML = `
            <div class="no-requests">
                <i class="fas fa-tools" style="font-size: 3rem; color: #ccc; margin-bottom: 20px;"></i>
                <h3>No Maintenance Requests</h3>
                <p>No maintenance requests found. Click "New Request" to create one.</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    requests.forEach(request => {
        const priorityClass = getPriorityClass(request.priority);
        const statusClass = getStatusClass(request.status);
        const formattedDate = formatDate(request.created_at);
        
        html += `
            <div class="request-card ${priorityClass}">
                <div class="request-header">
                    <h3 class="request-title">${request.title}</h3>
                    <span class="status-badge ${statusClass}">${request.status.replace('_', ' ')}</span>
                </div>
                
                <div class="request-meta">
                    <span><i class="fas fa-building"></i> ${request.property_name || 'Property #' + request.property_id}</span>
                    <span><i class="fas fa-flag"></i> ${request.priority}</span>
                    <span><i class="fas fa-calendar"></i> ${formattedDate}</span>
                </div>
                
                <div class="request-description">
                    ${request.description || 'No description provided.'}
                </div>
                
                ${request.category ? `<div class="request-category"><strong>Category:</strong> ${request.category}</div>` : ''}
                
                ${request.assigned_to ? `<div class="request-assigned"><strong>Assigned to:</strong> ${request.assigned_to}</div>` : ''}
                
                <div class="request-actions">
                    <button class="btn-secondary" onclick="viewRequestDetails(${request.id})">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button class="btn-primary" onclick="updateRequestStatus(${request.id})">
                        <i class="fas fa-edit"></i> Update
                    </button>
                </div>
            </div>
        `;
    });
    
    requestsGrid.innerHTML = html;
}

// Get priority CSS class
function getPriorityClass(priority) {
    switch(priority?.toLowerCase()) {
        case 'urgent':
        case 'high':
            return 'priority-high';
        case 'medium':
            return 'priority-medium';
        case 'low':
            return 'priority-low';
        default:
            return '';
    }
}

// Get status CSS class
function getStatusClass(status) {
    switch(status?.toLowerCase()) {
        case 'open':
            return 'status-pending';
        case 'in_progress':
            return 'status-active';
        case 'completed':
            return 'status-completed';
        case 'cancelled':
            return 'status-overdue';
        default:
            return '';
    }
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Update statistics
function updateStats(requests) {
    if (!requests) return;
    
    const openRequests = requests.filter(r => r.status === 'open').length;
    const inProgress = requests.filter(r => r.status === 'in_progress').length;
    const completed = requests.filter(r => r.status === 'completed').length;
    const urgent = requests.filter(r => r.priority === 'urgent').length;
    
    document.getElementById('openRequests').textContent = openRequests;
    document.getElementById('inProgress').textContent = inProgress;
    document.getElementById('completed').textContent = completed;
    document.getElementById('urgent').textContent = urgent;
}

// Filter requests based on search and filters
function filterRequests() {
    const searchTerm = document.getElementById('searchMaintenance').value.toLowerCase();
    const statusFilter = document.getElementById('maintenanceStatus').value;
    const priorityFilter = document.getElementById('maintenancePriority').value;
    
    const requestCards = document.querySelectorAll('.request-card');
    
    requestCards.forEach(card => {
        const title = card.querySelector('.request-title').textContent.toLowerCase();
        const description = card.querySelector('.request-description').textContent.toLowerCase();
        const statusBadge = card.querySelector('.status-badge');
        const status = statusBadge ? statusBadge.textContent.toLowerCase().replace(' ', '_') : '';
        const priority = card.classList.contains('priority-high') ? 'high' :
                        card.classList.contains('priority-medium') ? 'medium' :
                        card.classList.contains('priority-low') ? 'low' : '';
        
        const matchesSearch = title.includes(searchTerm) || description.includes(searchTerm);
        const matchesStatus = !statusFilter || status === statusFilter;
        const matchesPriority = !priorityFilter || priority === priorityFilter;
        
        if (matchesSearch && matchesStatus && matchesPriority) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Load properties for dropdown
async function loadPropertiesForDropdown() {
    try {
        const token = localStorage.getItem('token');
        
        // Fetch properties from API
        const response = await fetch('http://localhost/REALESTATE/api/properties.php', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load properties');
        }
        
        const data = await response.json();
        
        if (data.status === 'success') {
            populatePropertyDropdown(data.properties);
        }
        
    } catch (error) {
        console.error('Error loading properties:', error);
    }
}

// Populate property dropdown
function populatePropertyDropdown(properties) {
    const propertySelect = document.getElementById('requestProperty');
    
    if (!propertySelect || !properties) return;
    
    // Clear existing options except the first one
    while (propertySelect.options.length > 1) {
        propertySelect.remove(1);
    }
    
    // Add properties to dropdown
    properties.forEach(property => {
        const option = document.createElement('option');
        option.value = property.id;
        option.textContent = `${property.title} - ${property.location}`;
        propertySelect.appendChild(option);
    });
}

// Handle new request submission
async function handleNewRequest(event) {
    event.preventDefault();
    
    try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user'));
        
        // Get form data
        const formData = {
            property_id: document.getElementById('requestProperty').value,
            title: document.getElementById('requestTitle').value,
            description: document.getElementById('requestDescription').value,
            priority: document.getElementById('requestPriority').value,
            category: document.getElementById('requestCategory').value,
            requested_by: user.id,
            status: 'open',
            created_at: document.getElementById('requestDate').value || new Date().toISOString().split('T')[0]
        };
        
        // Validate required fields
        if (!formData.property_id || !formData.title || !formData.description || !formData.priority) {
            alert('Please fill in all required fields');
            return;
        }
        
        // Show loading state
        const submitBtn = event.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        submitBtn.disabled = true;
        
        // Submit to API
        const response = await fetch('http://localhost/REALESTATE/api/maintenance.php', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        // Reset button
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        
        if (data.status === 'success') {
            // Success
            alert('Maintenance request submitted successfully!');
            closeAllModals();
            loadMaintenanceRequests(); // Refresh the list
        } else {
            throw new Error(data.message || 'Failed to submit request');
        }
        
    } catch (error) {
        console.error('Error submitting maintenance request:', error);
        alert('Failed to submit maintenance request: ' + error.message);
        
        // Reset button if still disabled
        const submitBtn = event.target.querySelector('button[type="submit"]');
        if (submitBtn.disabled) {
            submitBtn.textContent = 'Submit Request';
            submitBtn.disabled = false;
        }
    }
}

// View request details
function viewRequestDetails(requestId) {
    // Implement view details functionality
    alert(`View details for request #${requestId}`);
    // You can open a modal or redirect to details page
}

// Update request status
async function updateRequestStatus(requestId) {
    try {
        const token = localStorage.getItem('token');
        
        // Get current status and ask for new status
        const newStatus = prompt('Enter new status (open, in_progress, completed, cancelled):');
        
        if (!newStatus || !['open', 'in_progress', 'completed', 'cancelled'].includes(newStatus)) {
            alert('Invalid status');
            return;
        }
        
        // Update via API
        const response = await fetch(`http://localhost/REALESTATE/api/maintenance.php?id=${requestId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            alert('Status updated successfully!');
            loadMaintenanceRequests(); // Refresh the list
        } else {
            throw new Error(data.message || 'Failed to update status');
        }
        
    } catch (error) {
        console.error('Error updating request status:', error);
        alert('Failed to update status: ' + error.message);
    }
}

// Display error message
function displayErrorMessage(message) {
    const requestsGrid = document.getElementById('requestsGrid');
    if (requestsGrid) {
        requestsGrid.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ff6b6b; margin-bottom: 20px;"></i>
                <h3>Error Loading Requests</h3>
                <p>${message}</p>
                <button class="btn-primary" onclick="loadMaintenanceRequests()">
                    <i class="fas fa-redo"></i> Retry
                </button>
            </div>
        `;
    }
}

// Add CSS for error messages
const style = document.createElement('style');
style.textContent = `
    .no-requests, .error-message {
        text-align: center;
        padding: 40px;
        background: white;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        grid-column: 1 / -1;
    }
    
    .no-requests h3, .error-message h3 {
        margin: 15px 0;
        color: #333;
    }
    
    .no-requests p, .error-message p {
        color: #666;
        margin-bottom: 20px;
    }
    
    .error-message {
        border-left: 5px solid #ff6b6b;
    }
`;
document.head.appendChild(style);

// Make functions available globally
window.viewRequestDetails = viewRequestDetails;
window.updateRequestStatus = updateRequestStatus;
window.loadMaintenanceRequests = loadMaintenanceRequests;