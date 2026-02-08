// Payments Management JavaScript
async function fetchPayments(filters = {}) {
    try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                queryParams.append(key, filters[key]);
            }
        });
        
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/payments.php${queryString ? '?' + queryString : ''}`;
        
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
            showError(data.message || 'Failed to fetch payments');
            return [];
        }
    } catch (error) {
        console.error('Error fetching payments:', error);
        showError('Network error occurred');
        return [];
    }
}

// Record payment
async function recordPayment(paymentData) {
    try {
        const response = await fetch(`${API_BASE_URL}/payments.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(paymentData)
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showSuccess('Payment recorded successfully');
            return data.data;
        } else {
            showError(data.message || 'Failed to record payment');
            return null;
        }
    } catch (error) {
        console.error('Error recording payment:', error);
        showError('Network error occurred');
        return null;
    }
}

// Get payment summary
async function getPaymentSummary() {
    try {
        const response = await fetch(`${API_BASE_URL}/payments.php?summary=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            return data.data;
        } else {
            console.error('Failed to fetch payment summary:', data.message);
            return null;
        }
    } catch (error) {
        console.error('Error fetching payment summary:', error);
        return null;
    }
}

// Get overdue payments
async function getOverduePayments() {
    try {
        const response = await fetch(`${API_BASE_URL}/payments.php?overdue=true`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            return data.data;
        } else {
            console.error('Failed to fetch overdue payments:', data.message);
            return [];
        }
    } catch (error) {
        console.error('Error fetching overdue payments:', error);
        return [];
    }
}

// Render payments table
function renderPaymentsTable(payments, containerId = 'paymentsTable') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (payments.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="text-center">No payments found</td></tr>';
        return;
    }
    
    const paymentsHtml = payments.map(payment => {
        // Determine status badge class
        let statusClass = 'badge-success';
        if (payment.payment_status === 'pending') statusClass = 'badge-warning';
        if (payment.payment_status === 'overdue') statusClass = 'badge-danger';
        if (payment.payment_status === 'partial') statusClass = 'badge-info';
        
        // Format dates
        const paymentDate = formatDate(payment.payment_date);
        const dueDate = formatDate(payment.due_date);
        
        return `
            <tr>
                <td>${payment.receipt_number || 'N/A'}</td>
                <td>${payment.property_name}</td>
                <td>${payment.tenant_name}</td>
                <td>Ksh ${parseFloat(payment.amount).toLocaleString()}</td>
                <td>${paymentDate}</td>
                <td>${dueDate}</td>
                <td>
                    <span class="badge ${statusClass}">${payment.payment_status}</span>
                </td>
                <td>${payment.payment_method || 'Cash'}</td>
            </tr>
        `;
    }).join('');
    
    container.innerHTML = paymentsHtml;
}

// Render payment summary
function renderPaymentSummary(summary) {
    if (!summary) return;
    
    // Update summary cards
    const paidElement = document.getElementById('totalPaid');
    const pendingElement = document.getElementById('totalPending');
    const overdueElement = document.getElementById('totalOverdue');
    const totalElement = document.getElementById('totalPayments');
    
    if (paidElement) paidElement.textContent = `Ksh ${parseFloat(summary.total_paid || 0).toLocaleString()}`;
    if (pendingElement) pendingElement.textContent = `Ksh ${parseFloat(summary.total_pending || 0).toLocaleString()}`;
    if (overdueElement) overdueElement.textContent = `Ksh ${parseFloat(summary.total_overdue || 0).toLocaleString()}`;
    if (totalElement) totalElement.textContent = summary.total_payments || 0;
}

// Initialize payments page
document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    // Check if we're on a payments page
    if (document.getElementById('paymentsTable')) {
        // Load payments
        const payments = await fetchPayments();
        renderPaymentsTable(payments);
        
        // Load payment summary
        const summary = await getPaymentSummary();
        renderPaymentSummary(summary);
        
        // Load overdue payments if on dashboard
        if (document.getElementById('overduePayments')) {
            const overduePayments = await getOverduePayments();
            renderPaymentsTable(overduePayments.slice(0, 5), 'overduePayments');
        }
    }
    
    // Check if we're on record payment page
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        setupPaymentForm();
    }
});

// Setup payment form
function setupPaymentForm() {
    const form = document.getElementById('paymentForm');
    
    // Load leases for dropdown
    loadLeasesForPayment();
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            lease_id: parseInt(document.getElementById('leaseId').value),
            tenant_id: parseInt(document.getElementById('tenantId').value),
            property_id: parseInt(document.getElementById('propertyId').value),
            amount: parseFloat(document.getElementById('amount').value),
            payment_date: document.getElementById('paymentDate').value,
            due_date: document.getElementById('dueDate').value,
            payment_method: document.getElementById('paymentMethod').value,
            payment_status: document.getElementById('paymentStatus').value,
            notes: document.getElementById('notes').value
        };
        
        const result = await recordPayment(formData);
        if (result) {
            // Print receipt
            printReceipt(result.receipt_number, formData.amount, formData.payment_date);
            
            setTimeout(() => {
                window.location.href = 'list.html';
            }, 3000);
        }
    });
}

// Load leases for payment dropdown
async function loadLeasesForPayment() {
    try {
        // Load active leases
        const response = await fetch(`${API_BASE_URL}/leases.php?status=active`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            const leaseSelect = document.getElementById('leaseId');
            if (leaseSelect) {
                leaseSelect.innerHTML = '<option value="">Select Lease</option>' +
                    data.data.map(lease => `
                        <option value="${lease.lease_id}" 
                                data-tenant-id="${lease.tenant_id}"
                                data-property-id="${lease.property_id}"
                                data-monthly-rent="${lease.monthly_rent}">
                            ${lease.property_name} - ${lease.tenant_name} (Ksh ${lease.monthly_rent}/month)
                        </option>
                    `).join('');
                
                // Update tenant and property when lease is selected
                leaseSelect.addEventListener('change', function() {
                    const selectedOption = this.options[this.selectedIndex];
                    if (selectedOption.value) {
                        document.getElementById('tenantId').value = selectedOption.dataset.tenantId;
                        document.getElementById('propertyId').value = selectedOption.dataset.propertyId;
                        document.getElementById('amount').value = selectedOption.dataset.monthlyRent;
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error loading leases:', error);
        showError('Failed to load leases');
    }
}

// Print receipt
function printReceipt(receiptNumber, amount, date) {
    const receiptContent = `
        <div style="padding: 20px; font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto;">
            <h2 style="text-align: center; color: #2c3e50;">PAYMENT RECEIPT</h2>
            <hr style="border: 1px solid #ddd; margin: 20px 0;">
            
            <div style="margin-bottom: 15px;">
                <strong>Receipt Number:</strong> ${receiptNumber}
            </div>
            
            <div style="margin-bottom: 15px;">
                <strong>Date:</strong> ${formatDate(date)}
            </div>
            
            <div style="margin-bottom: 15px;">
                <strong>Amount Paid:</strong> Ksh ${parseFloat(amount).toLocaleString()}
            </div>
            
            <div style="margin-bottom: 15px;">
                <strong>Payment Method:</strong> ${document.getElementById('paymentMethod').value}
            </div>
            
            <hr style="border: 1px solid #ddd; margin: 20px 0;">
            
            <div style="text-align: center; color: #7f8c8d; font-size: 0.9em;">
                Thank you for your payment!<br>
                Real Estate Management System
            </div>
        </div>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Receipt - ${receiptNumber}</title>
                <style>
                    body { margin: 0; padding: 20px; }
                    @media print {
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                ${receiptContent}
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(function() {
                            window.close();
                        }, 1000);
                    }
                </script>
            </body>
        </html>
    `);
    printWindow.document.close();
}