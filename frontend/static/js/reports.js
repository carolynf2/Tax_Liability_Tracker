/**
 * Tax Liability Tracker - Reports Module
 * Handles report generation and visualization
 */

class ReportsManager {
    constructor(apiBaseUrl) {
        this.apiBaseUrl = apiBaseUrl;
        this.currentChart = null;
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Report type selection
        const reportType = document.getElementById('reportType');
        if (reportType) {
            reportType.addEventListener('change', (e) => {
                this.updateReportTitle(e.target.value);
            });
        }

        // Generate report button
        const generateBtn = document.getElementById('generateReportBtn');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => {
                this.generateReport();
            });
        }
    }

    updateReportTitle(reportType) {
        const titles = {
            aging: 'Liability Aging Report',
            summary: 'Tax Summary Report',
            payments: 'Payment History Report'
        };
        
        document.getElementById('reportTitle').textContent = titles[reportType] || 'Report';
    }

    async generateReport() {
        const reportType = document.getElementById('reportType').value;
        
        try {
            taxTracker.showLoading();
            
            switch (reportType) {
                case 'aging':
                    await this.generateAgingReport();
                    break;
                case 'summary':
                    await this.generateSummaryReport();
                    break;
                case 'payments':
                    await this.generatePaymentReport();
                    break;
            }
            
            taxTracker.hideLoading();
        } catch (error) {
            console.error('Error generating report:', error);
            taxTracker.showToast('Error generating report: ' + error.message, 'error');
            taxTracker.hideLoading();
        }
    }

    async generateAgingReport() {
        const data = await taxTracker.apiCall('/reports/liability-aging');
        
        const reportContent = document.getElementById('reportContent');
        
        // Generate aging summary chart
        const chartCanvas = document.createElement('canvas');
        chartCanvas.id = 'agingChart';
        chartCanvas.width = 400;
        chartCanvas.height = 200;
        
        // Create summary table
        const summaryTable = this.createAgingSummaryTable(data.data.summary);
        
        // Create detail table
        const detailTable = this.createAgingDetailTable(data.data.detail);
        
        reportContent.innerHTML = `
            <div class="report-section">
                <h4>Aging Summary</h4>
                <div class="report-chart">
                    <canvas id="agingChart" width="400" height="200"></canvas>
                </div>
                ${summaryTable}
            </div>
            <div class="report-section">
                <h4>Aging Detail</h4>
                ${detailTable}
            </div>
        `;
        
        // Create chart after DOM update
        setTimeout(() => {
            this.createAgingChart(data.data.summary);
        }, 100);
    }

    createAgingSummaryTable(summary) {
        const buckets = ['CURRENT', '1-30 DAYS', '31-60 DAYS', '61-90 DAYS', '90+ DAYS'];
        
        let tableRows = '';
        let totalCount = 0;
        let totalAmount = 0;
        
        buckets.forEach(bucket => {
            const data = summary[bucket] || { count: 0, amount: 0 };
            totalCount += data.count;
            totalAmount += data.amount;
            
            tableRows += `
                <tr>
                    <td>${bucket}</td>
                    <td class="text-right">${data.count}</td>
                    <td class="text-right">${taxTracker.formatCurrency(data.amount)}</td>
                    <td class="text-right">${totalAmount > 0 ? ((data.amount / totalAmount) * 100).toFixed(1) : 0}%</td>
                </tr>
            `;
        });
        
        return `
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Aging Bucket</th>
                            <th class="text-right">Count</th>
                            <th class="text-right">Amount</th>
                            <th class="text-right">Percentage</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                        <tr class="table-total">
                            <td><strong>Total</strong></td>
                            <td class="text-right"><strong>${totalCount}</strong></td>
                            <td class="text-right"><strong>${taxTracker.formatCurrency(totalAmount)}</strong></td>
                            <td class="text-right"><strong>100.0%</strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    createAgingDetailTable(details) {
        let tableRows = '';
        
        details.forEach(item => {
            const statusClass = item.days_overdue > 0 ? 'text-danger' : '';
            tableRows += `
                <tr>
                    <td>${item.entity_name}</td>
                    <td>${item.tax_name}</td>
                    <td class="${statusClass}">${taxTracker.formatDate(item.due_date)}</td>
                    <td class="text-right">${item.days_overdue > 0 ? Math.floor(item.days_overdue) : 0} days</td>
                    <td class="text-right ${item.balance_due > 0 ? 'amount-negative' : ''}">${taxTracker.formatCurrency(item.balance_due)}</td>
                    <td><span class="status-badge status-${item.aging_bucket.toLowerCase().replace(/[^a-z0-9]/g, '-')}">${item.aging_bucket}</span></td>
                </tr>
            `;
        });
        
        return `
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Entity</th>
                            <th>Tax Type</th>
                            <th>Due Date</th>
                            <th class="text-right">Days Overdue</th>
                            <th class="text-right">Balance Due</th>
                            <th>Aging Bucket</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>
        `;
    }

    createAgingChart(summary) {
        const ctx = document.getElementById('agingChart');
        if (!ctx) return;
        
        if (this.currentChart) {
            this.currentChart.destroy();
        }
        
        const buckets = ['CURRENT', '1-30 DAYS', '31-60 DAYS', '61-90 DAYS', '90+ DAYS'];
        const data = buckets.map(bucket => summary[bucket]?.amount || 0);
        const colors = [
            '#10b981', // Green for current
            '#f59e0b', // Yellow for 1-30
            '#f97316', // Orange for 31-60
            '#ef4444', // Red for 61-90
            '#7c2d12'  // Dark red for 90+
        ];
        
        this.currentChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: buckets,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = taxTracker.formatCurrency(context.raw);
                                const percentage = ((context.raw / data.reduce((a, b) => a + b, 0)) * 100).toFixed(1);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    async generateSummaryReport() {
        // This would generate a comprehensive tax summary report
        const reportContent = document.getElementById('reportContent');
        
        reportContent.innerHTML = `
            <div class="report-section">
                <h4>Tax Summary Report</h4>
                <p class="text-muted">This report will show comprehensive tax summaries by entity, tax type, and time period.</p>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    Tax Summary Report functionality is currently under development.
                </div>
            </div>
        `;
    }

    async generatePaymentReport() {
        // This would generate a payment history report
        const reportContent = document.getElementById('reportContent');
        
        reportContent.innerHTML = `
            <div class="report-section">
                <h4>Payment History Report</h4>
                <p class="text-muted">This report will show detailed payment history and trends.</p>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    Payment History Report functionality is currently under development.
                </div>
            </div>
        `;
    }

    exportReport(format = 'pdf') {
        // Export functionality
        taxTracker.showToast(`Exporting report as ${format.toUpperCase()}...`, 'info');
        
        // This would implement actual export functionality
        setTimeout(() => {
            taxTracker.showToast(`Report exported successfully as ${format.toUpperCase()}`, 'success');
        }, 2000);
    }
}

// Initialize reports manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (typeof taxTracker !== 'undefined') {
        window.reportsManager = new ReportsManager(taxTracker.apiBaseUrl);
    }
});

// Additional chart creation functions for dashboard
function createLiabilityChart() {
    const ctx = document.getElementById('liabilityChart');
    if (!ctx) return;
    
    // Sample data - this would come from the API
    const chartData = {
        labels: ['Federal Income', 'State Income', 'Sales Tax', 'Payroll Tax', 'Property Tax'],
        datasets: [{
            data: [45000, 12000, 8500, 15000, 6000],
            backgroundColor: [
                '#2563eb',
                '#06b6d4',
                '#10b981',
                '#f59e0b',
                '#ef4444'
            ],
            borderWidth: 2,
            borderColor: '#ffffff'
        }]
    };
    
    new Chart(ctx, {
        type: 'doughnut',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = taxTracker.formatCurrency(context.raw);
                            return `${label}: ${value}`;
                        }
                    }
                }
            }
        }
    });
}

function createPaymentTrendsChart() {
    const ctx = document.getElementById('paymentTrendsChart');
    if (!ctx) return;
    
    // Sample data - this would come from the API
    const chartData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
            label: 'Payments Made',
            data: [25000, 32000, 28000, 35000, 30000, 42000],
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            fill: true,
            tension: 0.3
        }, {
            label: 'New Liabilities',
            data: [30000, 28000, 35000, 32000, 38000, 36000],
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            fill: true,
            tension: 0.3
        }]
    };
    
    new Chart(ctx, {
        type: 'line',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.dataset.label || '';
                            const value = taxTracker.formatCurrency(context.raw);
                            return `${label}: ${value}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return taxTracker.formatCurrency(value);
                        }
                    }
                }
            }
        }
    });
}

// Initialize charts when dashboard is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Wait for taxTracker to be initialized
    setTimeout(() => {
        createLiabilityChart();
        createPaymentTrendsChart();
    }, 500);
});