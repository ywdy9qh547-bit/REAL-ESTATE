// Properties Management JavaScript

// Fetch all properties
async function fetchProperties(filters = {}) {
    try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                queryParams.append(key, filters[key]);
            }
        });
        
        const queryString = queryParams.toString();
        const url = queryString 
            ? `${API_BASE_URL}/properties/search.php?${queryString}`
            : `${API_BASE_URL}/properties/index.php`;
        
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
            showError(data.message || 'Failed to fetch properties');
            return [];
        }
    } catch (error) {
        console.error('Error fetching properties:', error);
        showError('Network error occurred');
        return [];
    }
}

// Fetch single property
async function fetchProperty(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/properties/index.php?id=${id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.status === 401) {
            logout();
            return null;
        }
        
        const data = await response.json();
        
        if (data.status === 'success') {
            return data.data;
        } else {
            showError(data.message || 'Property not found');
            return null;
        }
    } catch (error) {
        console.error('Error fetching property:', error);
        showError('Network error occurred');
        return null;
    }
}

// Create new property
async function createProperty(propertyData) {
    try {
        const response = await fetch(`${API_BASE_URL}/properties/create.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(propertyData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Property created successfully');
            return data.data;
        } else {
            showError(data.message || 'Failed to create property');
            return null;
        }
    } catch (error) {
        console.error('Error creating property:', error);
        showError('Network error occurred');
        return null;
    }
}

// Update property
async function updateProperty(id, propertyData) {
    try {
        const response = await fetch(`${API_BASE_URL}/properties/index.php?id=${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(propertyData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Property updated successfully');
            return true;
        } else {
            showError(data.message || 'Failed to update property');
            return false;
        }
    } catch (error) {
        console.error('Error updating property:', error);
        showError('Network error occurred');
        return false;
    }
}

// Delete property
async function deleteProperty(id) {
    if (!confirm('Are you sure you want to delete this property?')) {
        return false;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/properties/index.php?id=${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Property deleted successfully');
            return true;
        } else {
            showError(data.message || 'Failed to delete property');
            return false;
        }
    } catch (error) {
        console.error('Error deleting property:', error);
        showError('Network error occurred');
        return false;
    }
}

// Render properties grid
function renderPropertiesGrid(properties, containerId = 'propertiesGrid') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (properties.length === 0) {
        container.innerHTML = '<div class="alert alert-info">No properties found</div>';
        return;
    }
    
    const user = getCurrentUser();
    const isAdminOrAgent = user && (user.user_type === 'admin' || user.user_type === 'agent');
    
    const propertiesHtml = properties.map(property => `
        <div class="property-card" data-id="${property.property_id}">
            <img src="${property.featured_image || 'assets/images/default-property.jpg'}" 
                 alt="${property.property_name}" 
                 class="property-image" 
                 onerror="this.src='assets/images/default-property.jpg'">
            <div class="property-content">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <h3 class="property-title">${property.property_name}</h3>
                    <span class="property-status status-${property.status}">
                        ${property.status}
                    </span>
                </div>
                <div class="property-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${property.address}, ${property.city}
                </div>
                <div class="property-details">
                    <div class="property-detail">
                        <span class="detail-label">Type</span>
                        <span class="detail-value">${property.property_type}</span>
                    </div>
                    <div class="property-detail">
                        <span class="detail-label">Bedrooms</span>
                        <span class="detail-value">${property.bedrooms || '-'}</span>
                    </div>
                    <div class="property-detail">
                        <span class="detail-label">Bathrooms</span>
                        <span class="detail-value">${property.bathrooms || '-'}</span>
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                    <div class="property-price">Ksh ${parseFloat(property.rent_amount).toLocaleString()}/month</div>
                    <div class="property-actions">
                        <button class="btn btn-sm" onclick="viewProperty(${property.property_id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        ${isAdminOrAgent ? `
                        <button class="btn btn-sm btn-success" onclick="editProperty(${property.property_id})">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = propertiesHtml;
}

// View property details
async function viewProperty(id) {
    const property = await fetchProperty(id);
    if (!property) return;
    
    // Create modal content
    const modalContent = `
        <div class="modal active" id="propertyModal">
            <div class="modal-content">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h2>${property.property_name}</h2>
                    <button class="btn btn-sm" onclick="closeModal()">&times;</button>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                    <div>
                        <img src="${property.featured_image || 'assets/images/default-property.jpg'}" 
                             alt="${property.property_name}" 
                             style="width: 100%; border-radius: 8px; margin-bottom: 1rem;">
                        
                        <div class="property-details-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem;">
                            <div>
                                <strong>Property Type:</strong><br>
                                ${property.property_type}
                            </div>
                            <div>
                                <strong>Status:</strong><br>
                                <span class="badge badge-${property.status === 'available' ? 'success' : 'primary'}">
                                    ${property.status}
                                </span>
                            </div>
                            <div>
                                <strong>Bedrooms:</strong><br>
                                ${property.bedrooms || '-'}
                            </div>
                            <div>
                                <strong>Bathrooms:</strong><br>
                                ${property.bathrooms || '-'}
                            </div>
                            <div>
                                <strong>Square Feet:</strong><br>
                                ${property.square_feet || '-'}
                            </div>
                            <div>
                                <strong>Year Built:</strong><br>
                                ${property.year_built || '-'}
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h3>Details</h3>
                        <p>${property.description || 'No description available.'}</p>
                        
                        <div style="margin: 1.5rem 0; padding: 1rem; background: #f8f9fa; border-radius: 8px;">
                            <div style="font-size: 1.5rem; font-weight: bold; color: #e74c3c;">
                                Ksh ${parseFloat(property.rent_amount).toLocaleString()}/month
                            </div>
                            <div style="color: #7f8c8d; margin-top: 0.5rem;">
                                Deposit: Ksh ${parseFloat(property.deposit_amount || 0).toLocaleString()}
                            </div>
                        </div>
                        
                        <h3>Location</h3>
                        <p><i class="fas fa-map-marker-alt"></i> ${property.address}, ${property.city}</p>
                        <p>${property.neighborhood || ''}</p>
                        
                        <h3>Contact Information</h3>
                        <p><strong>Owner:</strong> ${property.owner_name || 'Not specified'}</p>
                        <p><strong>Agent:</strong> ${property.agent_name || 'Not specified'}</p>
                        
                        ${property.owner_phone ? `<p><strong>Owner Phone:</strong> ${property.owner_phone}</p>` : ''}
                        ${property.agent_phone ? `<p><strong>Agent Phone:</strong> ${property.agent_phone}</p>` : ''}
                        
                        <div style="margin-top: 2rem; display: flex; gap: 1rem;">
                            <button class="btn btn-success" onclick="applyForProperty(${property.property_id})">
                                <i class="fas fa-file-signature"></i> Apply Now
                            </button>
                            <button class="btn" onclick="closeModal()">
                                Close
                            </button>
                        </div>
                    </div>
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

// Apply for property
async function applyForProperty(propertyId) {
    const user = getCurrentUser();
    
    if (!user) {
        showError('Please login to apply for properties');
        window.location.href = 'login.html';
        return;
    }
    
    if (user.user_type !== 'tenant') {
        showError('Only tenants can apply for properties');
        return;
    }
    
    // In a real application, this would open an application form
    showSuccess('Application process started. Please contact the agent for more details.');
    closeModal();
}

// Edit property
async function editProperty(id) {
    const property = await fetchProperty(id);
    if (!property) return;
    
    // Redirect to edit page with property data
    localStorage.setItem('editProperty', JSON.stringify(property));
    window.location.href = 'pages/properties/add.html?edit=true';
}

// Close modal
function closeModal() {
    const modal = document.getElementById('propertyModal');
    if (modal) {
        modal.remove();
    }
}

// Initialize properties page
document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    // Check if we're on a properties page
    if (document.getElementById('propertiesGrid')) {
        // Load properties
        const properties = await fetchProperties();
        renderPropertiesGrid(properties);
        
        // Setup filters
        setupPropertyFilters();
    }
    
    // Check if we're on add/edit property page
    const propertyForm = document.getElementById('propertyForm');
    if (propertyForm) {
        setupPropertyForm();
    }
});

// Setup property filters
function setupPropertyFilters() {
    const filterForm = document.getElementById('filterForm');
    if (!filterForm) return;
    
    filterForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const filters = {
            type: document.getElementById('filterType').value,
            city: document.getElementById('filterCity').value,
            status: document.getElementById('filterStatus').value,
            min_price: document.getElementById('filterMinPrice').value,
            max_price: document.getElementById('filterMaxPrice').value,
            bedrooms: document.getElementById('filterBedrooms').value
        };
        
        // Remove empty filters
        Object.keys(filters).forEach(key => {
            if (!filters[key]) delete filters[key];
        });
        
        const properties = await fetchProperties(filters);
        renderPropertiesGrid(properties);
    });
    
    // Clear filters
    const clearBtn = document.getElementById('clearFilters');
    if (clearBtn) {
        clearBtn.addEventListener('click', async function() {
            filterForm.reset();
            const properties = await fetchProperties();
            renderPropertiesGrid(properties);
        });
    }
}

// Setup property form
function setupPropertyForm() {
    const form = document.getElementById('propertyForm');
    const urlParams = new URLSearchParams(window.location.search);
    const isEditMode = urlParams.get('edit') === 'true';
    
    if (isEditMode) {
        const propertyStr = localStorage.getItem('editProperty');
        if (propertyStr) {
            const property = JSON.parse(propertyStr);
            populateForm(property);
            localStorage.removeItem('editProperty');
        }
    }
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            property_name: document.getElementById('propertyName').value,
            description: document.getElementById('description').value,
            property_type: document.getElementById('propertyType').value,
            address: document.getElementById('address').value,
            city: document.getElementById('city').value,
            neighborhood: document.getElementById('neighborhood').value,
            bedrooms: parseInt(document.getElementById('bedrooms').value) || 0,
            bathrooms: parseInt(document.getElementById('bathrooms').value) || 0,
            square_feet: parseFloat(document.getElementById('squareFeet').value) || 0,
            year_built: document.getElementById('yearBuilt').value,
            rent_amount: parseFloat(document.getElementById('rentAmount').value),
            deposit_amount: parseFloat(document.getElementById('depositAmount').value) || 0,
            status: document.getElementById('status').value,
            featured_image: document.getElementById('featuredImage').value
        };
        
        // Remove empty values
        Object.keys(formData).forEach(key => {
            if (formData[key] === null || formData[key] === undefined || formData[key] === '') {
                delete formData[key];
            }
        });
        
        if (isEditMode) {
            const propertyId = document.getElementById('propertyId').value;
            const success = await updateProperty(propertyId, formData);
            if (success) {
                setTimeout(() => {
                    window.location.href = 'list.html';
                }, 1500);
            }
        } else {
            const result = await createProperty(formData);
            if (result) {
                setTimeout(() => {
                    window.location.href = 'list.html';
                }, 1500);
            }
        }
    });
}

// Populate form with property data
function populateForm(property) {
    document.getElementById('propertyId').value = property.property_id;
    document.getElementById('propertyName').value = property.property_name;
    document.getElementById('description').value = property.description || '';
    document.getElementById('propertyType').value = property.property_type;
    document.getElementById('address').value = property.address;
    document.getElementById('city').value = property.city;
    document.getElementById('neighborhood').value = property.neighborhood || '';
    document.getElementById('bedrooms').value = property.bedrooms || '';
    document.getElementById('bathrooms').value = property.bathrooms || '';
    document.getElementById('squareFeet').value = property.square_feet || '';
    document.getElementById('yearBuilt').value = property.year_built || '';
    document.getElementById('rentAmount').value = property.rent_amount;
    document.getElementById('depositAmount').value = property.deposit_amount || '';
    document.getElementById('status').value = property.status;
    document.getElementById('featuredImage').value = property.featured_image || '';
}