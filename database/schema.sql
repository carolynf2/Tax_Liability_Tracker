-- Tax Liability Tracking System Database Schema
-- SQLite schema for comprehensive tax management

-- Tax Entities (Companies, Individuals, etc.)
CREATE TABLE tax_entities (
    entity_id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_name VARCHAR(200) NOT NULL,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('INDIVIDUAL', 'CORPORATION', 'PARTNERSHIP', 'LLC', 'S_CORP')),
    tax_id_number VARCHAR(50) UNIQUE NOT NULL, -- SSN, EIN, etc.
    business_address TEXT,
    mailing_address TEXT,
    contact_phone VARCHAR(20),
    contact_email VARCHAR(100),
    incorporation_date DATE,
    fiscal_year_end DATE,
    industry_code VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tax Types and Categories
CREATE TABLE tax_types (
    tax_type_id INTEGER PRIMARY KEY AUTOINCREMENT,
    tax_name VARCHAR(100) NOT NULL,
    tax_code VARCHAR(20) UNIQUE NOT NULL,
    tax_category VARCHAR(50) NOT NULL, -- FEDERAL, STATE, LOCAL, SALES, PAYROLL, PROPERTY
    jurisdiction VARCHAR(100) NOT NULL, -- US, CA, NY, etc.
    tax_rate DECIMAL(5,4), -- Base tax rate if applicable
    is_percentage BOOLEAN DEFAULT TRUE,
    filing_frequency VARCHAR(20), -- MONTHLY, QUARTERLY, ANNUALLY
    due_day INTEGER, -- Day of month/quarter due
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tax Liability Records
CREATE TABLE tax_liabilities (
    liability_id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_id INTEGER NOT NULL,
    tax_type_id INTEGER NOT NULL,
    tax_period_start DATE NOT NULL,
    tax_period_end DATE NOT NULL,
    due_date DATE NOT NULL,
    
    -- Calculated amounts
    gross_income DECIMAL(15,2) DEFAULT 0,
    taxable_income DECIMAL(15,2) DEFAULT 0,
    tax_base_amount DECIMAL(15,2) DEFAULT 0,
    tax_rate_applied DECIMAL(5,4),
    calculated_tax DECIMAL(15,2) DEFAULT 0,
    
    -- Adjustments and penalties
    adjustments DECIMAL(15,2) DEFAULT 0,
    penalties DECIMAL(15,2) DEFAULT 0,
    interest DECIMAL(15,2) DEFAULT 0,
    
    -- Final amounts
    total_liability DECIMAL(15,2) DEFAULT 0,
    amount_paid DECIMAL(15,2) DEFAULT 0,
    balance_due DECIMAL(15,2) DEFAULT 0,
    
    -- Status and metadata
    status VARCHAR(20) DEFAULT 'CALCULATED' CHECK (status IN ('CALCULATED', 'FILED', 'PAID', 'OVERDUE', 'AMENDED')),
    filing_date DATE,
    payment_date DATE,
    
    -- Calculation details
    calculation_method VARCHAR(50),
    calculation_notes TEXT,
    supporting_data JSON,
    
    created_by VARCHAR(100),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (entity_id) REFERENCES tax_entities(entity_id),
    FOREIGN KEY (tax_type_id) REFERENCES tax_types(tax_type_id)
);

-- Tax Payments
CREATE TABLE tax_payments (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    liability_id INTEGER NOT NULL,
    payment_date DATE NOT NULL,
    payment_amount DECIMAL(15,2) NOT NULL,
    payment_method VARCHAR(30), -- CHECK, ACH, WIRE, CREDIT_CARD, CASH
    payment_reference VARCHAR(100), -- Check number, transaction ID, etc.
    payment_status VARCHAR(20) DEFAULT 'PROCESSED' CHECK (payment_status IN ('PENDING', 'PROCESSED', 'FAILED', 'REVERSED')),
    
    -- Allocation breakdown
    principal_amount DECIMAL(15,2) DEFAULT 0,
    interest_amount DECIMAL(15,2) DEFAULT 0,
    penalty_amount DECIMAL(15,2) DEFAULT 0,
    
    notes TEXT,
    created_by VARCHAR(100),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (liability_id) REFERENCES tax_liabilities(liability_id)
);

-- Tax Filing History
CREATE TABLE tax_filings (
    filing_id INTEGER PRIMARY KEY AUTOINCREMENT,
    liability_id INTEGER NOT NULL,
    filing_date DATE NOT NULL,
    filing_method VARCHAR(30), -- ELECTRONIC, PAPER, EXTENSION
    confirmation_number VARCHAR(100),
    filing_status VARCHAR(20) DEFAULT 'FILED' CHECK (filing_status IN ('DRAFT', 'FILED', 'ACCEPTED', 'REJECTED', 'AMENDED')),
    
    -- Filing details
    preparer_name VARCHAR(200),
    preparer_id VARCHAR(50), -- PTIN or other ID
    return_type VARCHAR(50),
    
    -- File attachments
    return_file_path VARCHAR(500),
    supporting_docs_path VARCHAR(500),
    
    notes TEXT,
    created_by VARCHAR(100),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (liability_id) REFERENCES tax_liabilities(liability_id)
);

-- Estimated Tax Payments
CREATE TABLE estimated_payments (
    estimated_payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_id INTEGER NOT NULL,
    tax_type_id INTEGER NOT NULL,
    tax_year INTEGER NOT NULL,
    quarter INTEGER NOT NULL CHECK (quarter IN (1, 2, 3, 4)),
    
    due_date DATE NOT NULL,
    estimated_amount DECIMAL(15,2) NOT NULL,
    actual_payment DECIMAL(15,2) DEFAULT 0,
    payment_date DATE,
    
    status VARCHAR(20) DEFAULT 'DUE' CHECK (status IN ('DUE', 'PAID', 'OVERDUE', 'WAIVED')),
    
    calculation_basis TEXT,
    notes TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (entity_id) REFERENCES tax_entities(entity_id),
    FOREIGN KEY (tax_type_id) REFERENCES tax_types(tax_type_id)
);

-- Tax Deductions and Credits
CREATE TABLE tax_adjustments (
    adjustment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    liability_id INTEGER NOT NULL,
    adjustment_type VARCHAR(20) NOT NULL CHECK (adjustment_type IN ('DEDUCTION', 'CREDIT', 'EXEMPTION')),
    adjustment_code VARCHAR(50),
    adjustment_name VARCHAR(200) NOT NULL,
    adjustment_amount DECIMAL(15,2) NOT NULL,
    
    -- Supporting information
    description TEXT,
    supporting_documentation VARCHAR(500),
    irs_code VARCHAR(20),
    
    is_carryforward BOOLEAN DEFAULT FALSE,
    carryforward_years INTEGER,
    
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (liability_id) REFERENCES tax_liabilities(liability_id)
);

-- Tax Notices and Correspondence
CREATE TABLE tax_notices (
    notice_id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_id INTEGER NOT NULL,
    liability_id INTEGER,
    
    notice_date DATE NOT NULL,
    notice_type VARCHAR(50), -- AUDIT, DEFICIENCY, REFUND, INFO_REQUEST
    notice_number VARCHAR(100),
    issuing_authority VARCHAR(100),
    
    subject VARCHAR(200),
    description TEXT,
    amount_assessed DECIMAL(15,2),
    response_due_date DATE,
    
    status VARCHAR(30) DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED', 'UNDER_REVIEW', 'RESPONDED', 'RESOLVED', 'APPEALED')),
    
    document_path VARCHAR(500),
    response_notes TEXT,
    resolved_date DATE,
    
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (entity_id) REFERENCES tax_entities(entity_id),
    FOREIGN KEY (liability_id) REFERENCES tax_liabilities(liability_id)
);

-- Audit Trail
CREATE TABLE audit_log (
    audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_name VARCHAR(50) NOT NULL,
    record_id INTEGER NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_values JSON,
    new_values JSON,
    changed_by VARCHAR(100),
    change_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    change_reason TEXT
);

-- Tax Calendar Events
CREATE TABLE tax_calendar (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_id INTEGER,
    tax_type_id INTEGER,
    
    event_name VARCHAR(200) NOT NULL,
    event_type VARCHAR(30), -- FILING_DUE, PAYMENT_DUE, ESTIMATED_DUE, NOTICE_RESPONSE
    event_date DATE NOT NULL,
    
    description TEXT,
    priority VARCHAR(10) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_pattern VARCHAR(20), -- MONTHLY, QUARTERLY, ANNUALLY
    
    reminder_days INTEGER DEFAULT 7,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_date DATE,
    
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (entity_id) REFERENCES tax_entities(entity_id),
    FOREIGN KEY (tax_type_id) REFERENCES tax_types(tax_type_id)
);

-- System Configuration
CREATE TABLE system_config (
    config_key VARCHAR(100) PRIMARY KEY,
    config_value TEXT,
    config_description TEXT,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes for Performance
CREATE INDEX idx_tax_liabilities_entity ON tax_liabilities(entity_id);
CREATE INDEX idx_tax_liabilities_type ON tax_liabilities(tax_type_id);
CREATE INDEX idx_tax_liabilities_due_date ON tax_liabilities(due_date);
CREATE INDEX idx_tax_liabilities_status ON tax_liabilities(status);
CREATE INDEX idx_tax_payments_liability ON tax_payments(liability_id);
CREATE INDEX idx_tax_payments_date ON tax_payments(payment_date);
CREATE INDEX idx_tax_filings_liability ON tax_filings(liability_id);
CREATE INDEX idx_estimated_payments_entity ON estimated_payments(entity_id);
CREATE INDEX idx_tax_notices_entity ON tax_notices(entity_id);
CREATE INDEX idx_tax_calendar_date ON tax_calendar(event_date);
CREATE INDEX idx_audit_log_table_record ON audit_log(table_name, record_id);

-- Create Views for Common Queries
CREATE VIEW tax_liability_summary AS
SELECT 
    tl.liability_id,
    te.entity_name,
    tt.tax_name,
    tt.tax_category,
    tl.tax_period_start,
    tl.tax_period_end,
    tl.due_date,
    tl.total_liability,
    tl.amount_paid,
    tl.balance_due,
    tl.status,
    CASE 
        WHEN tl.due_date < date('now') AND tl.balance_due > 0 THEN 'OVERDUE'
        WHEN tl.due_date <= date('now', '+7 days') AND tl.balance_due > 0 THEN 'DUE_SOON'
        ELSE tl.status
    END as computed_status
FROM tax_liabilities tl
JOIN tax_entities te ON tl.entity_id = te.entity_id
JOIN tax_types tt ON tl.tax_type_id = tt.tax_type_id
WHERE te.is_active = TRUE;

CREATE VIEW upcoming_obligations AS
SELECT 
    tc.event_id,
    tc.entity_id,
    te.entity_name,
    tc.event_name,
    tc.event_type,
    tc.event_date,
    tc.priority,
    tc.description,
    julianday(tc.event_date) - julianday('now') as days_until_due
FROM tax_calendar tc
JOIN tax_entities te ON tc.entity_id = te.entity_id
WHERE tc.is_completed = FALSE 
    AND tc.event_date >= date('now')
    AND tc.event_date <= date('now', '+90 days')
ORDER BY tc.event_date;

CREATE VIEW entity_tax_summary AS
SELECT 
    te.entity_id,
    te.entity_name,
    te.entity_type,
    COUNT(DISTINCT tl.liability_id) as total_liabilities,
    SUM(tl.total_liability) as total_liability_amount,
    SUM(tl.amount_paid) as total_paid_amount,
    SUM(tl.balance_due) as total_balance_due,
    COUNT(CASE WHEN tl.status = 'OVERDUE' THEN 1 END) as overdue_count,
    SUM(CASE WHEN tl.status = 'OVERDUE' THEN tl.balance_due ELSE 0 END) as overdue_amount
FROM tax_entities te
LEFT JOIN tax_liabilities tl ON te.entity_id = tl.entity_id
WHERE te.is_active = TRUE
GROUP BY te.entity_id, te.entity_name, te.entity_type;

-- Insert default tax types
INSERT INTO tax_types (tax_name, tax_code, tax_category, jurisdiction, tax_rate, filing_frequency, due_day, description) VALUES
('Federal Income Tax', 'FIT', 'FEDERAL', 'US', NULL, 'ANNUALLY', 15, 'Federal corporate or individual income tax'),
('State Income Tax', 'SIT', 'STATE', 'STATE', NULL, 'ANNUALLY', 15, 'State income tax (varies by state)'),
('Sales Tax', 'ST', 'STATE', 'STATE', 0.0750, 'MONTHLY', 20, 'State and local sales tax'),
('Payroll Tax - Federal', 'FICA', 'FEDERAL', 'US', 0.1530, 'QUARTERLY', 31, 'FICA taxes (Social Security and Medicare)'),
('Unemployment Tax - Federal', 'FUTA', 'FEDERAL', 'US', 0.0060, 'QUARTERLY', 31, 'Federal unemployment tax'),
('Unemployment Tax - State', 'SUTA', 'STATE', 'STATE', 0.0340, 'QUARTERLY', 31, 'State unemployment tax'),
('Property Tax', 'PT', 'LOCAL', 'LOCAL', NULL, 'ANNUALLY', 31, 'Real estate property tax'),
('Franchise Tax', 'FT', 'STATE', 'STATE', NULL, 'ANNUALLY', 15, 'State franchise or privilege tax'),
('Estimated Tax - Federal', 'EST_FED', 'FEDERAL', 'US', NULL, 'QUARTERLY', 15, 'Federal estimated tax payments'),
('Estimated Tax - State', 'EST_STATE', 'STATE', 'STATE', NULL, 'QUARTERLY', 15, 'State estimated tax payments');

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, config_description) VALUES
('DEFAULT_PENALTY_RATE', '0.05', 'Default annual penalty rate for late payments'),
('DEFAULT_INTEREST_RATE', '0.03', 'Default annual interest rate for unpaid taxes'),
('REMINDER_DAYS_DEFAULT', '7', 'Default number of days before due date to send reminders'),
('TAX_YEAR_START_MONTH', '1', 'Month that tax year begins (1 = January)'),
('BACKUP_RETENTION_DAYS', '90', 'Number of days to retain database backups'),
('MAX_FILE_SIZE_MB', '50', 'Maximum file size for document uploads in MB');