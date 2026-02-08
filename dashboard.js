// Dashboard JavaScript

// Fetch dashboard statistics
async function fetchDashboardStats() {
    try {
        // Fetch property statistics
        const propertiesResponse = await fetch(`${API_BASE_URL}/properties.php?stats=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const propertiesData = await propertiesResponse.json();
        
        // Fetch payment summary
        const paymentsResponse = await fetch(`${API_BASE_URL}/payments.php?summary=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const paymentsData = await paymentsResponse.json();
        
        // Fetch maintenance statistics
        const maintenanceResponse = await fetch(`${API_BASE_URL}/maintenance.php?stats=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const maintenanceData = await maintenanceResponse.json();
        
        // Fetch expiring leases
        const leasesResponse = await fetch(`${API_BASE_URL}/leases.php?expiring=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const leasesData = await leasesResponse.json();
        
        // Fetch overdue payments
        const overdueResponse = await fetch(`${API_BASE_URL}/payments.php?overdue=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const overdueData = await overdueResponse.json();
        
        return {
            properties: propertiesData.status === 'success' ? propertiesData.data : {},
            payments: paymentsData.status === 'success' ? paymentsData.data : {},
            maintenance: maintenanceData.status === 'success' ? maintenanceData.data : {},
            expiringLeases: leasesData.status === 'success' ? leasesData.data : [],
            overduePayments: overdueData.status === 'success' ? overdueData.data : []
        };
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        return null;
    }
}

// Render dashboard statistics
function renderDashboardStats(stats) {
    if (!stats) return;
    
    // Update property stats
    if (stats.properties) {
        const totalElement = document.getElementById('totalProperties');
        const availableElement = document.getElementById('availableProperties');
        const rentedElement = document.getElementById('rentedProperties');
        const totalRentElement = document.getElementById('totalMonthlyRent');
        
        if (totalElement) totalElement.textContent = stats.properties.total_properties || 0;
        if (availableElement) availableElement.textContent = stats.properties.available_properties || 0;
        if (rentedElement) rentedElement.textContent = stats.properties.rented_properties || 0;
        if (totalRentElement) totalRentElement.textContent = `Ksh ${parseFloat(stats.properties.total_monthly_rent || 0).toLocaleString()}`;
    }
    
    // Update payment stats
    if (stats.payments) {
        renderPaymentSummary(stats.payments);
    }
    
    // Update maintenance stats
    if (stats.maintenance) {
        const totalRequestsElement = document.getElementById('totalMaintenanceRequests');
        const pendingRequestsElement = document.getElementById('pendingMaintenanceRequests');
        
        if (totalRequestsElement) totalRequestsElement.textContent = stats.maintenance.total_requests || 0;
        if (pendingRequestsElement) pendingRequestsElement.textContent = stats.maintenance.pending || 0;
    }
    
    // Render expiring leases
    if (stats.expiringLeases && stats.expiringLeases.length > 0) {
        renderExpiringLeases(stats.expiringLeases);
    }
    
    // Render overdue payments
    if (stats.overduePayments && stats.overduePayments.length > 0) {
        renderOverduePayments(stats.overduePayments);
    }
    
    // Render chart if available
    renderMonthlyChart();
}

// Render expiring leases
function renderExpiringLeases(leases) {
    const container = document.getElementById('expiringLeasesList');
    if (!container) return;
    
    const leasesHtml = leases.slice(0, 5).map(lease => {
        const endDate = new Date(lease.end_date);
        const today = new Date();
        const remainingDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
        
        return `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="fas fa-file-contract"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">
                        ${lease.property_name} - ${lease.tenant_name}
                    </div>
                    <div class="activity-time">
                        Expires in ${remainingDays} days (${formatDate(lease.end_date)})
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = leasesHtml;
}

// Render overdue payments
function renderOverduePayments(payments) {
    const container = document.getElementById('overduePaymentsList');
    if (!container) return;
    
    const paymentsHtml = payments.slice(0, 5).map(payment => {
        const dueDate = new Date(payment.due_date);
        const today = new Date();
        const overdueDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
        
        return `
            <div class="activity-item">
                <div class="activity-icon" style="background-color: #fdeaea; color: #e74c3c;">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">
                        ${payment.property_name} - ${payment.tenant_name}
                    </div>
                    <div class="activity-time">
                        Ksh ${parseFloat(payment.amount).toLocaleString()} overdue by ${overdueDays} days
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = paymentsHtml;
}

// Render monthly chart
function renderMonthlyChart() {
    const ctx = document.getElementById('monthlyChart');
    if (!ctx) return;
    
    // Sample data - in real app, fetch from API
    const monthlyData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
            label: 'Payments Received',
            data: [120000, 190000, 150000, 210000, 180000, 230000],
            backgroundColor: 'rgba(52, 152, 219, 0.2)',
            borderColor: 'rgba(52, 152, 219, 1)',
            borderWidth: 2,
            tension: 0.4
        }]
    };
    
    // Create chart if Chart.js is loaded
    if (typeof Chart !== 'undefined') {
        new Chart(ctx, {
            type: 'line',
            data: monthlyData,
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Monthly Payments Trend'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return 'Ksh ' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    // Load dashboard statistics
    const stats = await fetchDashboardStats();
    renderDashboardStats(stats);
    
    // Update welcome message
    const user = getCurrentUser();
    if (user) {
        const welcomeElement = document.getElementById('welcomeMessage');
        if (welcomeElement) {
            const hour = new Date().getHours();
            const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
            welcomeElement.textContent = `${greeting}, ${user.full_name || user.username}!`;
        }
    }
    
    // Load recent activity
    loadRecentActivity();
});

// Load recent activity
async function loadRecentActivity() {
    try {
        // Fetch recent payments
        const paymentsResponse = await fetch(`${API_BASE_URL}/payments.php?limit=5`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const paymentsData = await paymentsResponse.json();
        
        // Fetch recent maintenance requests
        const maintenanceResponse = await fetch(`${API_BASE_URL}/maintenance.php?limit=5`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const maintenanceData = await maintenanceResponse.json();
        
        // Combine and sort activities
        const activities = [];
        
        if (paymentsData.status === 'success') {
            paymentsData.data.forEach(payment => {
                activities.push({
                    type: 'payment',
                    title: `Payment received from ${payment.tenant_name}`,
                    description: `Ksh ${parseFloat(payment.amount).toLocaleString()} for ${payment.property_name}`,
                    time: new Date(payment.payment_date),
                    icon: 'fa-money-bill-wave',
                    color: '#2ecc71'
                });
            });
        }
        
        if (maintenanceData.status === 'success') {
            maintenanceData.data.forEach(request => {
                activities.push({
                    type: 'maintenance',
                    title: `Maintenance request: ${request.title}`,
                    description: request.property_name,
                    time: new Date(request.request_date),
                    icon: 'fa-tools',
                    color: '#f39c12'
                });
            });
        }
        
        // Sort by time (newest first)
        activities.sort((a, b) => b.time - a.time);
        
        // Render activities
        renderRecentActivity(activities.slice(0, 10));
    } catch (error) {
        console.error('Error loading recent activity:', error);
    }
}

// Render recent activity
function renderRecentActivity(activities) {
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    if (activities.length === 0) {
        container.innerHTML = '<div class="alert alert-info">No recent activity</div>';
        return;
    }
    
    const activitiesHtml = activities.map(activity => {
        const timeAgo = getTimeAgo(activity.time);
        
        return `
            <div class="activity-item">
                <div class="activity-icon" style="background-color: ${activity.color}20; color: ${activity.color};">
                    <i class="fas ${activity.icon}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">
                        ${activity.title}
                    </div>
                    <div class="activity-time">
                        ${activity.description} • ${timeAgo}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = activitiesHtml;
}

// Get time ago string
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) return interval + ' year' + (interval === 1 ? '' : 's') + ' ago';
    
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return interval + ' month' + (interval === 1 ? '' : 's') + ' ago';
    
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return interval + ' day' + (interval === 1 ? '' : 's') + ' ago';
    
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return interval + ' hour' + (interval === 1 ? '' : 's') + ' ago';
    
    interval = Math.floor(seconds / 60);
    if (interval >= 1) return interval + ' minute' + (interval === 1 ? '' : 's') + ' ago';
    
    return 'Just now';
}