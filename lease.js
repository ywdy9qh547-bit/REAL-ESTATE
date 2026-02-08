// Leases Management JavaScript

// Fetch all leases
async function fetchLeases(filters = {}) {
    try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                queryParams.append(key, filters[key]);
            }
        });
        
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/leases.php${queryString ? '?' + queryString : ''}`;
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.status === 401) {
            logout();
            return [];
        }
        
        const data = await response.json();
        
        if (data.status === 'success') {
            return data.data;
        } else {
            showError(data.message || 'Failed to fetch leases');
            return [];
        }
    } catch (error) {
        console.error('Error fetching leases:', error);
        showError('Network error occurred');
        return [];
    }
}

// Create new lease
async function createLease(leaseData) {
    try {
        const response = await fetch(`${API_BASE_URL}/leases.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(leaseData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Lease created successfully');
            return data.data;
        } else {
            showError(data.message || 'Failed to create lease');
            return null;
        }
    } catch (error) {
        console.error('Error creating lease:', error);
        showError('Network error occurred');
        return null;
    }
}

// Update lease status
async function updateLeaseStatus(leaseId, status) {
    try {
        const response = await fetch(`${API_BASE_URL}/leases.php?id=${leaseId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ status })
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Lease status updated successfully');
            return true;
        } else {
            showError(data.message || 'Failed to update lease status');
            return false;
        }
    } catch (error) {
        console.error('Error updating lease:', error);
        showError('Network error occurred');
        return false;
    }
}

// Render leases table
function renderLeasesTable(leases, containerId = 'leasesTable') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (leases.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="text-center">No leases found</td></tr>';
        return;
    }
    
    const user = getCurrentUser();
    const isAdminOrAgent = user && (user.user_type === 'admin' || user.user_type === 'agent');
    
    const leasesHtml = leases.map(lease => {
        // Calculate remaining days
        const endDate = new Date(lease.end_date);
        const today = new Date();
        const remainingDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
        
        // Determine status badge class
        let statusClass = 'badge-primary';
        if (lease.lease_status === 'expired') statusClass = 'badge-danger';
        if (lease.lease_status === 'terminated') statusClass = 'badge-warning';
        if (lease.lease_status === 'pending') statusClass = 'badge-info';
        
        return `
            <tr>
                <td>${lease.property_name}</td>
                <td>${lease.tenant_name}</td>
                <td>${formatDate(lease.start_date)}</td>
                <td>${formatDate(lease.end_date)}</td>
                <td>Ksh ${parseFloat(lease.monthly_rent).toLocaleString()}</td>
                <td>
                    <span class="badge ${statusClass}">${lease.lease_status}</span>
                    ${remainingDays < 30 && lease.lease_status === 'active' ? 
                     `<br><small style="color: #e74c3c;">Expires in ${remainingDays} days</small>` : ''}
                </td>
                <td>
                    <button class="btn btn-sm" onclick="viewLease(${lease.lease_id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${isAdminOrAgent ? `
                    <button class="btn btn-sm btn-success" onclick="editLease(${lease.lease_id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
    
    container.innerHTML = leasesHtml;
}

// Format date helper
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// View lease details
async function viewLease(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/leases.php?id=${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            const lease = data.data;
            
            // Create modal content
            const modalContent = `
                <div class="modal active" id="leaseModal">
                    <div class="modal-content">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h2>Lease Details</h2>
                            <button class="btn btn-sm" onclick="closeModal()">&times;</button>
                        </div>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                            <div>
                                <h3>Property Information</h3>
                                <p><strong>Property:</strong> ${lease.property_name}</p>
                                <p><strong>Address:</strong> ${lease.address}</p>
                                <p><strong>Monthly Rent:</strong> Ksh ${parseFloat(lease.monthly_rent).toLocaleString()}</p>
                                
                                <h3 style="margin-top: 1.5rem;">Tenant Information</h3>
                                <p><strong>Name:</strong> ${lease.tenant_name}</p>
                                ${lease.tenant_email ? `<p><strong>Email:</strong> ${lease.tenant_email}</p>` : ''}
                                ${lease.tenant_phone ? `<p><strong>Phone:</strong> ${lease.tenant_phone}</p>` : ''}
                            </div>
                            
                            <div>
                                <h3>Lease Information</h3>
                                <p><strong>Start Date:</strong> ${formatDate(lease.start_date)}</p>
                                <p><strong>End Date:</strong> ${formatDate(lease.end_date)}</p>
                                <p><strong>Security Deposit:</strong> Ksh ${parseFloat(lease.security_deposit || 0).toLocaleString()}</p>
                                <p><strong>Status:</strong> 
                                    <span class="badge ${lease.lease_status === 'active' ? 'badge-success' : 'badge-warning'}">
                                        ${lease.lease_status}
                                    </span>
                                </p>
                                
                                <h3 style="margin-top: 1.5rem;">Owner Information</h3>
                                <p><strong>Name:</strong> ${lease.owner_name || 'Not specified'}</p>
                                ${lease.owner_phone ? `<p><strong>Phone:</strong> ${lease.owner_phone}</p>` : ''}
                                
                                ${lease.notes ? `
                                <h3 style="margin-top: 1.5rem;">Notes</h3>
                                <p>${lease.notes}</p>
                                ` : ''}
                            </div>
                        </div>
                        
                        <div style="margin-top: 2rem; display: flex; gap: 1rem; justify-content: flex-end;">
                            <button class="btn" onclick="closeModal()">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // Add modal to body
            const modalDiv = document.createElement('div');
            modalDiv.innerHTML = modalContent;
            document.body.appendChild(modalDiv);
            
            // Add close on background click
            modalDiv.querySelector('.modal').addEventListener('click', function(e) {
                if (e.target === this) {
                    closeModal();
                }
            });
        }
    } catch (error) {
        console.error('Error viewing lease:', error);
        showError('Failed to load lease details');
    }
}

// Initialize leases page
document.addEventListener('DOMContentLoaded', async function() {
    if (requireAuth()) return;
    
    // Check if we're on a leases page
    if (document.getElementById('leasesTable')) {
        // Load leases
        const leases = await fetchLeases();
        renderLeasesTable(leases);
        
        // Load expiring leases if on dashboard
        if (document.getElementById('expiringLeases')) {
            const expiringLeases = leases.filter(lease => {
                if (lease.lease_status !== 'active') return false;
                const endDate = new Date(lease.end_date);
                const today = new Date();
                const remainingDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
                return remainingDays <= 30;
            });
            
            renderLeasesTable(expiringLeases.slice(0, 5), 'expiringLeases');
        }
    }
    
    // Check if we're on add lease page
    const leaseForm = document.getElementById('leaseForm');
    if (leaseForm) {
        setupLeaseForm();
    }
});

// Setup lease form
function setupLeaseForm() {
    const form = document.getElementById('leaseForm');
    
    // Load properties and tenants for dropdowns
    loadPropertiesAndTenants();
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            property_id: parseInt(document.getElementById('propertyId').value),
            tenant_id: parseInt(document.getElementById('tenantId').value),
            start_date: document.getElementById('startDate').value,
            end_date: document.getElementById('endDate').value,
            monthly_rent: parseFloat(document.getElementById('monthlyRent').value),
            security_deposit: parseFloat(document.getElementById('securityDeposit').value) || 0,
            lease_status: document.getElementById('leaseStatus').value,
            notes: document.getElementById('notes').value
        };
        
        const result = await createLease(formData);
        if (result) {
            setTimeout(() => {
                window.location.href = 'list.html';
            }, 1500);
        }
    });
}

// Load properties and tenants for dropdowns
async function loadPropertiesAndTenants() {
    try {
        // Load properties
        const propertiesResponse = await fetch(`${API_BASE_URL}/properties/index.php`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const propertiesData = await propertiesResponse.json();
        
        if (propertiesData.status === 'success') {
            const propertySelect = document.getElementById('propertyId');
            if (propertySelect) {
                propertySelect.innerHTML = '<option value="">Select Property</option>' +
                    propertiesData.data.map(property => `
                        <option value="${property.property_id}">
                            ${property.property_name} - ${property.address} (Ksh ${property.rent_amount}/month)
                        </option>
                    `).join('');
            }
        }
        
        // Load tenants
        const usersResponse = await fetch(`${API_BASE_URL}/auth/users.php?type=tenant`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const usersData = await usersResponse.json();
        
        if (usersData.status === 'success') {
            const tenantSelect = document.getElementById('tenantId');
            if (tenantSelect) {
                tenantSelect.innerHTML = '<option value="">Select Tenant</option>' +
                    usersData.data.map(user => `
                        <option value="${user.user_id}">
                            ${user.full_name} (${user.username})
                        </option>
                    `).join('');
            }
        }
    } catch (error) {
        console.error('Error loading dropdowns:', error);
        showError('Failed to load form data');
    }
}