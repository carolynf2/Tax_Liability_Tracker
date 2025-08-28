/**
 * Tax Liability Tracker - Main Application JavaScript
 * Core functionality and utilities
 */

class TaxTracker {
    constructor() {
        this.apiBaseUrl = '/api';
        this.currentSection = 'dashboard';
        this.init();
    }

    init() {
        this.bindGlobalEvents();
        this.loadInitialData();
    }

    bindGlobalEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                this.showSection(section);
            });
        });

        // Mobile menu toggle
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle) {
            menuToggle.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('open');
            });
        }

        // Modal close events
        document.getElementById('modalClose').addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('modal').addEventListener('click', (e) => {
            if (e.target.id === 'modal') {
                this.hideModal();
            }
        });

        // Toast close event
        document.querySelector('.toast-close').addEventListener('click', () => {
            this.hideToast();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideModal();
                this.hideToast();
            }
        });
    }

    async loadInitialData() {
        try {
            this.showLoading();
            
            // Load dashboard data first
            await this.loadDashboardData();
            
            // Load entities for dropdowns
            await this.loadEntities();
            
            // Load tax types
            await this.loadTaxTypes();
            
            this.hideLoading();
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showToast('Error loading application data', 'error');
            this.hideLoading();
        }
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Remove active from all nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Show selected section
        const section = document.getElementById(sectionName);
        const navLink = document.querySelector(`.nav-link[data-section="${sectionName}"]`);
        
        if (section && navLink) {
            section.classList.add('active');
            navLink.classList.add('active');
            
            // Update page title
            const title = navLink.textContent.trim();
            document.getElementById('pageTitle').textContent = title;
            
            this.currentSection = sectionName;
            
            // Load section-specific data
            this.loadSectionData(sectionName);
            
            // Close mobile menu
            document.querySelector('.sidebar').classList.remove('open');
        }
    }

    async loadSectionData(sectionName) {
        switch (sectionName) {
            case 'dashboard':
                await this.loadDashboardData();
                break;
            case 'entities':
                await this.loadEntitiesTable();
                break;
            case 'liabilities':
                await this.loadLiabilitiesTable();
                break;
            case 'payments':
                await this.loadPaymentsTable();
                break;
            case 'calendar':
                await this.loadCalendarEvents();
                break;
            case 'reports':
                // Reports are loaded on demand
                break;
            case 'calculator':
                // Calculator is static
                break;
        }
    }

    // API Utilities
    async apiCall(endpoint, options = {}) {
        const url = `${this.apiBaseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'API call failed');
            }
            
            return data;
        } catch (error) {
            console.error(`API call failed: ${endpoint}`, error);
            throw error;
        }
    }

    // Dashboard Data Loading
    async loadDashboardData() {
        try {
            const data = await this.apiCall('/dashboard/summary');
            this.updateDashboardStats(data.data);
            
            // Load recent liabilities
            const liabilities = await this.apiCall('/liabilities?limit=5');
            this.updateRecentLiabilities(liabilities.data);
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    updateDashboardStats(stats) {
        document.getElementById('totalEntities').textContent = stats.entities.total_entities;
        document.getElementById('totalLiabilities').textContent = this.formatCurrency(stats.liabilities.total_liability_amount);
        document.getElementById('overdueAmount').textContent = this.formatCurrency(stats.liabilities.overdue_amount);
        document.getElementById('upcomingObligations').textContent = stats.upcoming_obligations;
    }

    updateRecentLiabilities(liabilities) {
        const tbody = document.getElementById('recentLiabilitiesTable');
        tbody.innerHTML = '';
        
        liabilities.slice(0, 5).forEach(liability => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${liability.entity_name}</td>
                <td>${liability.tax_name}</td>
                <td>${this.formatDate(liability.due_date)}</td>
                <td>${this.formatCurrency(liability.total_liability)}</td>
                <td><span class="status-badge status-${liability.status.toLowerCase()}">${liability.status}</span></td>
            `;
            tbody.appendChild(row);
        });
    }

    // Entity Management
    async loadEntities() {
        try {
            const data = await this.apiCall('/entities');
            this.entities = data.data;
            this.updateEntityDropdowns();
        } catch (error) {
            console.error('Error loading entities:', error);
        }
    }

    async loadEntitiesTable() {
        try {
            const data = await this.apiCall('/entities');
            const tbody = document.getElementById('entitiesTable');
            tbody.innerHTML = '';
            
            data.data.forEach(entity => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <div>
                            <strong>${entity.entity_name}</strong>
                            <br>
                            <small class="text-muted">${entity.tax_id_number}</small>
                        </div>
                    </td>
                    <td><span class="status-badge">${entity.entity_type}</span></td>
                    <td>${entity.tax_id_number}</td>
                    <td>
                        ${entity.contact_email ? `<div>${entity.contact_email}</div>` : ''}
                        ${entity.contact_phone ? `<div>${entity.contact_phone}</div>` : ''}
                    </td>
                    <td>$0.00</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="taxTracker.viewEntity(${entity.entity_id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-outline" onclick="taxTracker.editEntity(${entity.entity_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        } catch (error) {
            console.error('Error loading entities table:', error);
        }
    }

    updateEntityDropdowns() {
        const dropdowns = ['entityFilter', 'calcEntityId'];
        
        dropdowns.forEach(dropdownId => {
            const dropdown = document.getElementById(dropdownId);
            if (dropdown) {
                // Clear existing options (except first)
                while (dropdown.children.length > 1) {
                    dropdown.removeChild(dropdown.lastChild);
                }
                
                // Add entity options
                this.entities.forEach(entity => {
                    const option = document.createElement('option');
                    option.value = entity.entity_id;
                    option.textContent = entity.entity_name;
                    dropdown.appendChild(option);
                });
            }
        });
    }

    // Tax Types
    async loadTaxTypes() {
        try {
            const data = await this.apiCall('/tax-types');
            this.taxTypes = data.data;
        } catch (error) {
            console.error('Error loading tax types:', error);
        }
    }

    // Liabilities Management
    async loadLiabilitiesTable(filters = {}) {
        try {
            let queryParams = new URLSearchParams();
            
            if (filters.entity_id) queryParams.append('entity_id', filters.entity_id);
            if (filters.status) queryParams.append('status', filters.status);
            if (filters.due_soon) queryParams.append('due_soon', 'true');
            
            const url = queryParams.toString() ? `/liabilities?${queryParams}` : '/liabilities';
            const data = await this.apiCall(url);
            
            const tbody = document.getElementById('liabilitiesTable');
            tbody.innerHTML = '';
            
            data.data.forEach(liability => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${liability.entity_name}</td>
                    <td>${liability.tax_name}</td>
                    <td>${this.formatDateRange(liability.tax_period_start, liability.tax_period_end)}</td>
                    <td class="${this.isOverdue(liability.due_date) ? 'text-danger' : ''}">${this.formatDate(liability.due_date)}</td>
                    <td>${this.formatCurrency(liability.total_liability)}</td>
                    <td class="${liability.balance_due > 0 ? 'amount-negative' : 'amount-positive'}">${this.formatCurrency(liability.balance_due)}</td>
                    <td><span class="status-badge status-${liability.computed_status.toLowerCase().replace('_', '-')}">${liability.computed_status}</span></td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="taxTracker.viewLiability(${liability.liability_id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${liability.balance_due > 0 ? `<button class="btn btn-sm btn-success" onclick="taxTracker.recordPayment(${liability.liability_id})">
                            <i class="fas fa-credit-card"></i>
                        </button>` : ''}
                    </td>
                `;
                tbody.appendChild(row);
            });
        } catch (error) {
            console.error('Error loading liabilities table:', error);
        }
    }

    // Payments Management
    async loadPaymentsTable() {
        try {
            // This would load from a payments endpoint
            const tbody = document.getElementById('paymentsTable');
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Payment history will be displayed here</td></tr>';
        } catch (error) {
            console.error('Error loading payments table:', error);
        }
    }

    // Calendar Management
    async loadCalendarEvents() {
        try {
            const data = await this.apiCall('/calendar/events');
            this.renderCalendar(data.data);
        } catch (error) {
            console.error('Error loading calendar events:', error);
        }
    }

    renderCalendar(events) {
        const grid = document.getElementById('calendarGrid');
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        // Update calendar title
        document.getElementById('calendarTitle').textContent = 
            new Date(currentYear, currentMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        // Clear existing grid
        grid.innerHTML = '';
        
        // Add day headers
        const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        dayHeaders.forEach(day => {
            const header = document.createElement('div');
            header.className = 'calendar-day-header';
            header.textContent = day;
            grid.appendChild(header);
        });
        
        // Get first day of month and number of days
        const firstDay = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        
        // Add empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.className = 'calendar-day other-month';
            grid.appendChild(emptyDay);
        }
        
        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            
            if (day === today.getDate() && currentMonth === today.getMonth()) {
                dayElement.classList.add('today');
            }
            
            dayElement.innerHTML = `<div class="calendar-day-number">${day}</div>`;
            
            // Add events for this day
            const dayDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayEvents = events.filter(event => event.event_date === dayDate);
            
            dayEvents.forEach(event => {
                const eventElement = document.createElement('div');
                eventElement.className = 'calendar-event';
                eventElement.textContent = event.event_name;
                eventElement.title = event.description;
                dayElement.appendChild(eventElement);
            });
            
            grid.appendChild(dayElement);
        }
    }

    // Modal Management
    showModal(title, content) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = content;
        document.getElementById('modal').classList.add('show');
    }

    hideModal() {
        document.getElementById('modal').classList.remove('show');
    }

    // Loading States
    showLoading() {
        document.getElementById('loadingOverlay').classList.add('show');
    }

    hideLoading() {
        document.getElementById('loadingOverlay').classList.remove('show');
    }

    // Toast Notifications
    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        const messageEl = toast.querySelector('.toast-message');
        const iconEl = toast.querySelector('.toast-icon');
        
        // Remove existing type classes
        toast.className = 'toast';
        toast.classList.add(type);
        
        // Set icon based on type
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        iconEl.className = `toast-icon ${icons[type] || icons.info}`;
        messageEl.textContent = message;
        
        // Show toast
        toast.classList.add('show');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.hideToast();
        }, 5000);
    }

    hideToast() {
        document.getElementById('toast').classList.remove('show');
    }

    // Utility Functions
    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        }).format(amount || 0);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatDateRange(startDate, endDate) {
        return `${this.formatDate(startDate)} - ${this.formatDate(endDate)}`;
    }

    isOverdue(dateString) {
        if (!dateString) return false;
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date < today;
    }

    // Entity Actions
    viewEntity(entityId) {
        // Implementation for viewing entity details
        this.showModal('Entity Details', '<p>Entity details will be shown here.</p>');
    }

    editEntity(entityId) {
        // Implementation for editing entity
        this.showModal('Edit Entity', '<p>Entity edit form will be shown here.</p>');
    }

    // Liability Actions
    viewLiability(liabilityId) {
        // Implementation for viewing liability details
        this.showModal('Liability Details', '<p>Liability details will be shown here.</p>');
    }

    recordPayment(liabilityId) {
        // Implementation for recording payment
        this.showModal('Record Payment', '<p>Payment form will be shown here.</p>');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taxTracker = new TaxTracker();
});

// Tax Calculator functionality
document.addEventListener('DOMContentLoaded', () => {
    const calculatorForm = document.getElementById('taxCalculatorForm');
    if (calculatorForm) {
        calculatorForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(calculatorForm);
            const data = {
                income: formData.get('income') || document.getElementById('calcIncome').value,
                entity_type: formData.get('entity_type') || document.getElementById('calcEntityType').value,
                tax_type: formData.get('tax_type') || document.getElementById('calcTaxType').value
            };
            
            try {
                taxTracker.showLoading();
                const result = await taxTracker.apiCall('/calculate-tax', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                
                document.getElementById('calculationResults').innerHTML = `
                    <div class="result-item">
                        <span class="result-label">Taxable Income:</span>
                        <span class="result-value">${taxTracker.formatCurrency(result.data.income)}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Tax Rate:</span>
                        <span class="result-value">${result.data.effective_rate.toFixed(2)}%</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Calculated Tax:</span>
                        <span class="result-value">${taxTracker.formatCurrency(result.data.calculated_tax)}</span>
                    </div>
                `;
                
                taxTracker.hideLoading();
            } catch (error) {
                console.error('Tax calculation error:', error);
                taxTracker.showToast('Error calculating tax: ' + error.message, 'error');
                taxTracker.hideLoading();
            }
        });
    }
});

// Filter functionality for liabilities
document.addEventListener('DOMContentLoaded', () => {
    const entityFilter = document.getElementById('entityFilter');
    const statusFilter = document.getElementById('statusFilter');
    const dueSoonFilter = document.getElementById('dueSoonFilter');
    
    if (entityFilter && statusFilter && dueSoonFilter) {
        const applyFilters = () => {
            const filters = {
                entity_id: entityFilter.value,
                status: statusFilter.value,
                due_soon: dueSoonFilter.classList.contains('active')
            };
            
            if (taxTracker.currentSection === 'liabilities') {
                taxTracker.loadLiabilitiesTable(filters);
            }
        };
        
        entityFilter.addEventListener('change', applyFilters);
        statusFilter.addEventListener('change', applyFilters);
        dueSoonFilter.addEventListener('click', (e) => {
            e.preventDefault();
            dueSoonFilter.classList.toggle('active');
            applyFilters();
        });
    }
});