#!/usr/bin/env python3
"""
Tax Liability Tracking System - Flask Backend API
Comprehensive backend for tax liability management and reporting
"""

import os
import sqlite3
import json
from datetime import datetime, date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import List, Dict, Optional, Any
import logging

from flask import Flask, request, jsonify, render_template, send_from_directory, g
from flask_cors import CORS
import pandas as pd

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__, template_folder='../frontend/templates', static_folder='../frontend/static')
app.config['SECRET_KEY'] = 'tax-liability-tracker-2025'
CORS(app)

# Database configuration
DATABASE_PATH = os.path.join(os.path.dirname(__file__), '..', 'database', 'tax_tracker.db')
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), '..', 'database', 'schema.sql')


class TaxCalculator:
    """Tax calculation utilities"""
    
    @staticmethod
    def calculate_federal_income_tax(income: Decimal, entity_type: str, tax_year: int = 2024) -> Decimal:
        """Calculate federal income tax based on entity type and income"""
        if entity_type == 'CORPORATION':
            # Corporate tax rate (simplified - actual rates may vary)
            return income * Decimal('0.21')
        elif entity_type == 'INDIVIDUAL':
            # Progressive tax brackets (simplified 2024 rates)
            brackets = [
                (Decimal('11000'), Decimal('0.10')),
                (Decimal('44725'), Decimal('0.12')),
                (Decimal('95375'), Decimal('0.22')),
                (Decimal('182050'), Decimal('0.24')),
                (Decimal('231250'), Decimal('0.32')),
                (Decimal('578125'), Decimal('0.35')),
                (float('inf'), Decimal('0.37'))
            ]
            
            tax = Decimal('0')
            remaining_income = income
            prev_bracket = Decimal('0')
            
            for bracket_limit, rate in brackets:
                if remaining_income <= 0:
                    break
                
                taxable_in_bracket = min(remaining_income, bracket_limit - prev_bracket)
                tax += taxable_in_bracket * rate
                remaining_income -= taxable_in_bracket
                prev_bracket = bracket_limit
                
                if bracket_limit == float('inf'):
                    break
            
            return tax.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        else:
            # Default rate for other entity types
            return income * Decimal('0.15')
    
    @staticmethod
    def calculate_payroll_taxes(wages: Decimal) -> Dict[str, Decimal]:
        """Calculate payroll taxes (FICA, FUTA, etc.)"""
        fica_rate = Decimal('0.0765')  # 7.65% (6.2% SS + 1.45% Medicare)
        futa_rate = Decimal('0.006')   # 0.6% on first $7,000
        
        # FICA on all wages
        fica_tax = wages * fica_rate
        
        # FUTA on first $7,000
        futa_base = min(wages, Decimal('7000'))
        futa_tax = futa_base * futa_rate
        
        return {
            'fica_tax': fica_tax.quantize(Decimal('0.01')),
            'futa_tax': futa_tax.quantize(Decimal('0.01')),
            'total_payroll_tax': (fica_tax + futa_tax).quantize(Decimal('0.01'))
        }
    
    @staticmethod
    def calculate_penalties_and_interest(balance: Decimal, due_date: date, 
                                       penalty_rate: Decimal = Decimal('0.05'),
                                       interest_rate: Decimal = Decimal('0.03')) -> Dict[str, Decimal]:
        """Calculate penalties and interest on overdue tax liabilities"""
        if balance <= 0:
            return {'penalties': Decimal('0'), 'interest': Decimal('0'), 'total': Decimal('0')}
        
        today = date.today()
        if due_date >= today:
            return {'penalties': Decimal('0'), 'interest': Decimal('0'), 'total': Decimal('0')}
        
        days_overdue = (today - due_date).days
        
        # Penalty calculation (simplified - actual penalties may have different rules)
        penalty_months = max(1, days_overdue // 30)
        penalties = balance * penalty_rate * Decimal(penalty_months) / Decimal('12')
        
        # Interest calculation (daily compounding)
        daily_interest_rate = interest_rate / Decimal('365')
        interest = balance * daily_interest_rate * Decimal(days_overdue)
        
        penalties = penalties.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        interest = interest.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        
        return {
            'penalties': penalties,
            'interest': interest,
            'total': penalties + interest
        }


class DatabaseManager:
    """Database management utilities"""
    
    @staticmethod
    def get_db():
        """Get database connection"""
        if 'db' not in g:
            g.db = sqlite3.connect(DATABASE_PATH)
            g.db.row_factory = sqlite3.Row
        return g.db
    
    @staticmethod
    def close_db(error):
        """Close database connection"""
        db = g.pop('db', None)
        if db is not None:
            db.close()
    
    @staticmethod
    def init_database():
        """Initialize database with schema"""
        if not os.path.exists(os.path.dirname(DATABASE_PATH)):
            os.makedirs(os.path.dirname(DATABASE_PATH))
        
        if not os.path.exists(DATABASE_PATH):
            logger.info(f"Creating database at {DATABASE_PATH}")
            
            with open(SCHEMA_PATH, 'r') as f:
                schema = f.read()
            
            conn = sqlite3.connect(DATABASE_PATH)
            conn.executescript(schema)
            conn.commit()
            conn.close()
            
            logger.info("Database initialized successfully")


# Initialize database on startup
with app.app_context():
    DatabaseManager.init_database()

app.teardown_appcontext(DatabaseManager.close_db)


@app.route('/')
def index():
    """Main dashboard page"""
    return render_template('index.html')


@app.route('/api/entities', methods=['GET'])
def get_entities():
    """Get all tax entities"""
    try:
        db = DatabaseManager.get_db()
        entities = db.execute("""
            SELECT * FROM tax_entities 
            WHERE is_active = TRUE 
            ORDER BY entity_name
        """).fetchall()
        
        return jsonify({
            'success': True,
            'data': [dict(entity) for entity in entities]
        })
    except Exception as e:
        logger.error(f"Error fetching entities: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/entities', methods=['POST'])
def create_entity():
    """Create a new tax entity"""
    try:
        data = request.get_json()
        required_fields = ['entity_name', 'entity_type', 'tax_id_number']
        
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        db = DatabaseManager.get_db()
        cursor = db.execute("""
            INSERT INTO tax_entities 
            (entity_name, entity_type, tax_id_number, business_address, 
             mailing_address, contact_phone, contact_email, incorporation_date,
             fiscal_year_end, industry_code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data['entity_name'],
            data['entity_type'],
            data['tax_id_number'],
            data.get('business_address'),
            data.get('mailing_address'),
            data.get('contact_phone'),
            data.get('contact_email'),
            data.get('incorporation_date'),
            data.get('fiscal_year_end'),
            data.get('industry_code')
        ))
        
        db.commit()
        entity_id = cursor.lastrowid
        
        return jsonify({
            'success': True,
            'entity_id': entity_id,
            'message': 'Entity created successfully'
        })
        
    except Exception as e:
        logger.error(f"Error creating entity: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/entities/<int:entity_id>', methods=['GET'])
def get_entity(entity_id):
    """Get a specific tax entity"""
    try:
        db = DatabaseManager.get_db()
        entity = db.execute("""
            SELECT * FROM tax_entities WHERE entity_id = ?
        """, (entity_id,)).fetchone()
        
        if not entity:
            return jsonify({'success': False, 'error': 'Entity not found'}), 404
        
        return jsonify({
            'success': True,
            'data': dict(entity)
        })
        
    except Exception as e:
        logger.error(f"Error fetching entity: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/tax-types', methods=['GET'])
def get_tax_types():
    """Get all tax types"""
    try:
        db = DatabaseManager.get_db()
        tax_types = db.execute("""
            SELECT * FROM tax_types 
            WHERE is_active = TRUE 
            ORDER BY tax_category, tax_name
        """).fetchall()
        
        return jsonify({
            'success': True,
            'data': [dict(tax_type) for tax_type in tax_types]
        })
        
    except Exception as e:
        logger.error(f"Error fetching tax types: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/liabilities', methods=['GET'])
def get_liabilities():
    """Get tax liabilities with optional filtering"""
    try:
        entity_id = request.args.get('entity_id', type=int)
        status = request.args.get('status')
        due_soon = request.args.get('due_soon', type=bool)
        
        db = DatabaseManager.get_db()
        
        query = "SELECT * FROM tax_liability_summary WHERE 1=1"
        params = []
        
        if entity_id:
            query += " AND entity_id = ?"
            params.append(entity_id)
        
        if status:
            query += " AND status = ?"
            params.append(status)
        
        if due_soon:
            query += " AND computed_status = 'DUE_SOON'"
        
        query += " ORDER BY due_date"
        
        liabilities = db.execute(query, params).fetchall()
        
        return jsonify({
            'success': True,
            'data': [dict(liability) for liability in liabilities]
        })
        
    except Exception as e:
        logger.error(f"Error fetching liabilities: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/liabilities', methods=['POST'])
def create_liability():
    """Create a new tax liability"""
    try:
        data = request.get_json()
        required_fields = ['entity_id', 'tax_type_id', 'tax_period_start', 'tax_period_end', 'due_date']
        
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        # Calculate tax liability
        calculator = TaxCalculator()
        
        gross_income = Decimal(str(data.get('gross_income', 0)))
        taxable_income = Decimal(str(data.get('taxable_income', gross_income)))
        
        # Get entity type for tax calculation
        db = DatabaseManager.get_db()
        entity = db.execute("SELECT entity_type FROM tax_entities WHERE entity_id = ?", 
                          (data['entity_id'],)).fetchone()
        
        if not entity:
            return jsonify({'success': False, 'error': 'Entity not found'}), 404
        
        # Get tax type for calculation method
        tax_type = db.execute("SELECT * FROM tax_types WHERE tax_type_id = ?", 
                            (data['tax_type_id'],)).fetchone()
        
        if not tax_type:
            return jsonify({'success': False, 'error': 'Tax type not found'}), 404
        
        # Calculate tax based on type
        if tax_type['tax_code'] in ['FIT', 'SIT']:
            calculated_tax = calculator.calculate_federal_income_tax(
                taxable_income, entity['entity_type']
            )
            tax_rate_applied = calculated_tax / taxable_income if taxable_income > 0 else Decimal('0')
        elif tax_type['tax_code'] in ['FICA', 'FUTA', 'SUTA']:
            payroll_taxes = calculator.calculate_payroll_taxes(taxable_income)
            calculated_tax = payroll_taxes['total_payroll_tax']
            tax_rate_applied = Decimal(str(tax_type['tax_rate'] or 0))
        elif tax_type['tax_rate']:
            tax_rate_applied = Decimal(str(tax_type['tax_rate']))
            calculated_tax = taxable_income * tax_rate_applied
        else:
            calculated_tax = Decimal(str(data.get('calculated_tax', 0)))
            tax_rate_applied = calculated_tax / taxable_income if taxable_income > 0 else Decimal('0')
        
        # Calculate penalties and interest if overdue
        due_date_obj = datetime.strptime(data['due_date'], '%Y-%m-%d').date()
        penalties_interest = calculator.calculate_penalties_and_interest(
            calculated_tax, due_date_obj
        )
        
        adjustments = Decimal(str(data.get('adjustments', 0)))
        total_liability = calculated_tax + adjustments + penalties_interest['total']
        
        cursor = db.execute("""
            INSERT INTO tax_liabilities 
            (entity_id, tax_type_id, tax_period_start, tax_period_end, due_date,
             gross_income, taxable_income, tax_base_amount, tax_rate_applied,
             calculated_tax, adjustments, penalties, interest, total_liability,
             balance_due, calculation_method, calculation_notes, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data['entity_id'],
            data['tax_type_id'],
            data['tax_period_start'],
            data['tax_period_end'],
            data['due_date'],
            float(gross_income),
            float(taxable_income),
            float(taxable_income),
            float(tax_rate_applied),
            float(calculated_tax),
            float(adjustments),
            float(penalties_interest['penalties']),
            float(penalties_interest['interest']),
            float(total_liability),
            float(total_liability),  # Initial balance due equals total liability
            f"Auto-calculated using {tax_type['tax_code']} rules",
            data.get('calculation_notes', ''),
            data.get('created_by', 'system')
        ))
        
        db.commit()
        liability_id = cursor.lastrowid
        
        return jsonify({
            'success': True,
            'liability_id': liability_id,
            'calculated_tax': float(calculated_tax),
            'total_liability': float(total_liability),
            'message': 'Tax liability created successfully'
        })
        
    except Exception as e:
        logger.error(f"Error creating liability: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/liabilities/<int:liability_id>', methods=['GET'])
def get_liability(liability_id):
    """Get a specific tax liability with details"""
    try:
        db = DatabaseManager.get_db()
        
        # Get liability details
        liability = db.execute("""
            SELECT tl.*, te.entity_name, te.entity_type, tt.tax_name, tt.tax_category
            FROM tax_liabilities tl
            JOIN tax_entities te ON tl.entity_id = te.entity_id
            JOIN tax_types tt ON tl.tax_type_id = tt.tax_type_id
            WHERE tl.liability_id = ?
        """, (liability_id,)).fetchone()
        
        if not liability:
            return jsonify({'success': False, 'error': 'Liability not found'}), 404
        
        # Get related payments
        payments = db.execute("""
            SELECT * FROM tax_payments 
            WHERE liability_id = ? 
            ORDER BY payment_date DESC
        """, (liability_id,)).fetchall()
        
        # Get related filings
        filings = db.execute("""
            SELECT * FROM tax_filings 
            WHERE liability_id = ? 
            ORDER BY filing_date DESC
        """, (liability_id,)).fetchall()
        
        # Get adjustments
        adjustments = db.execute("""
            SELECT * FROM tax_adjustments 
            WHERE liability_id = ? 
            ORDER BY adjustment_type, adjustment_name
        """, (liability_id,)).fetchall()
        
        return jsonify({
            'success': True,
            'data': {
                'liability': dict(liability),
                'payments': [dict(payment) for payment in payments],
                'filings': [dict(filing) for filing in filings],
                'adjustments': [dict(adjustment) for adjustment in adjustments]
            }
        })
        
    except Exception as e:
        logger.error(f"Error fetching liability details: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/payments', methods=['POST'])
def record_payment():
    """Record a tax payment"""
    try:
        data = request.get_json()
        required_fields = ['liability_id', 'payment_date', 'payment_amount']
        
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        payment_amount = Decimal(str(data['payment_amount']))
        
        db = DatabaseManager.get_db()
        
        # Get current liability balance
        liability = db.execute("""
            SELECT balance_due, penalties, interest 
            FROM tax_liabilities 
            WHERE liability_id = ?
        """, (data['liability_id'],)).fetchone()
        
        if not liability:
            return jsonify({'success': False, 'error': 'Liability not found'}), 404
        
        # Allocate payment (interest first, then penalties, then principal)
        remaining_payment = payment_amount
        interest_amount = min(remaining_payment, Decimal(str(liability['interest'])))
        remaining_payment -= interest_amount
        
        penalty_amount = min(remaining_payment, Decimal(str(liability['penalties'])))
        remaining_payment -= penalty_amount
        
        principal_amount = remaining_payment
        
        # Record payment
        cursor = db.execute("""
            INSERT INTO tax_payments 
            (liability_id, payment_date, payment_amount, payment_method,
             payment_reference, principal_amount, interest_amount, penalty_amount,
             notes, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data['liability_id'],
            data['payment_date'],
            float(payment_amount),
            data.get('payment_method', 'UNKNOWN'),
            data.get('payment_reference', ''),
            float(principal_amount),
            float(interest_amount),
            float(penalty_amount),
            data.get('notes', ''),
            data.get('created_by', 'system')
        ))
        
        # Update liability balance
        db.execute("""
            UPDATE tax_liabilities 
            SET amount_paid = amount_paid + ?,
                balance_due = balance_due - ?,
                status = CASE WHEN balance_due - ? <= 0.01 THEN 'PAID' ELSE status END,
                updated_date = CURRENT_TIMESTAMP
            WHERE liability_id = ?
        """, (float(payment_amount), float(payment_amount), float(payment_amount), data['liability_id']))
        
        db.commit()
        payment_id = cursor.lastrowid
        
        return jsonify({
            'success': True,
            'payment_id': payment_id,
            'allocation': {
                'principal': float(principal_amount),
                'interest': float(interest_amount),
                'penalties': float(penalty_amount)
            },
            'message': 'Payment recorded successfully'
        })
        
    except Exception as e:
        logger.error(f"Error recording payment: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/dashboard/summary', methods=['GET'])
def get_dashboard_summary():
    """Get dashboard summary statistics"""
    try:
        db = DatabaseManager.get_db()
        
        # Get entity summary
        entity_summary = db.execute("""
            SELECT 
                COUNT(*) as total_entities,
                COUNT(CASE WHEN entity_type = 'CORPORATION' THEN 1 END) as corporations,
                COUNT(CASE WHEN entity_type = 'INDIVIDUAL' THEN 1 END) as individuals
            FROM tax_entities 
            WHERE is_active = TRUE
        """).fetchone()
        
        # Get liability summary
        liability_summary = db.execute("""
            SELECT 
                COUNT(*) as total_liabilities,
                COALESCE(SUM(total_liability), 0) as total_liability_amount,
                COALESCE(SUM(balance_due), 0) as total_balance_due,
                COUNT(CASE WHEN status = 'OVERDUE' THEN 1 END) as overdue_count,
                COALESCE(SUM(CASE WHEN status = 'OVERDUE' THEN balance_due ELSE 0 END), 0) as overdue_amount
            FROM tax_liabilities
        """).fetchone()
        
        # Get upcoming obligations
        upcoming = db.execute("""
            SELECT COUNT(*) as count
            FROM upcoming_obligations
            WHERE days_until_due <= 30
        """).fetchone()
        
        # Get recent activity
        recent_payments = db.execute("""
            SELECT COUNT(*) as count, COALESCE(SUM(payment_amount), 0) as amount
            FROM tax_payments
            WHERE payment_date >= date('now', '-30 days')
        """).fetchone()
        
        return jsonify({
            'success': True,
            'data': {
                'entities': dict(entity_summary),
                'liabilities': dict(liability_summary),
                'upcoming_obligations': upcoming['count'],
                'recent_payments': {
                    'count': recent_payments['count'],
                    'amount': recent_payments['amount']
                }
            }
        })
        
    except Exception as e:
        logger.error(f"Error fetching dashboard summary: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/calendar/events', methods=['GET'])
def get_calendar_events():
    """Get tax calendar events"""
    try:
        start_date = request.args.get('start_date', (date.today() - timedelta(days=30)).isoformat())
        end_date = request.args.get('end_date', (date.today() + timedelta(days=90)).isoformat())
        
        db = DatabaseManager.get_db()
        events = db.execute("""
            SELECT tc.*, te.entity_name
            FROM tax_calendar tc
            LEFT JOIN tax_entities te ON tc.entity_id = te.entity_id
            WHERE tc.event_date BETWEEN ? AND ?
            ORDER BY tc.event_date, tc.priority DESC
        """, (start_date, end_date)).fetchall()
        
        return jsonify({
            'success': True,
            'data': [dict(event) for event in events]
        })
        
    except Exception as e:
        logger.error(f"Error fetching calendar events: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/reports/liability-aging', methods=['GET'])
def get_liability_aging_report():
    """Generate liability aging report"""
    try:
        db = DatabaseManager.get_db()
        
        aging_data = db.execute("""
            SELECT 
                te.entity_name,
                tl.liability_id,
                tt.tax_name,
                tl.due_date,
                tl.balance_due,
                julianday('now') - julianday(tl.due_date) as days_overdue,
                CASE 
                    WHEN julianday('now') - julianday(tl.due_date) <= 0 THEN 'CURRENT'
                    WHEN julianday('now') - julianday(tl.due_date) <= 30 THEN '1-30 DAYS'
                    WHEN julianday('now') - julianday(tl.due_date) <= 60 THEN '31-60 DAYS'
                    WHEN julianday('now') - julianday(tl.due_date) <= 90 THEN '61-90 DAYS'
                    ELSE '90+ DAYS'
                END as aging_bucket
            FROM tax_liabilities tl
            JOIN tax_entities te ON tl.entity_id = te.entity_id
            JOIN tax_types tt ON tl.tax_type_id = tt.tax_type_id
            WHERE tl.balance_due > 0
            ORDER BY days_overdue DESC, tl.balance_due DESC
        """).fetchall()
        
        # Group by aging bucket
        aging_summary = {}
        for row in aging_data:
            bucket = row['aging_bucket']
            if bucket not in aging_summary:
                aging_summary[bucket] = {'count': 0, 'amount': 0}
            
            aging_summary[bucket]['count'] += 1
            aging_summary[bucket]['amount'] += row['balance_due']
        
        return jsonify({
            'success': True,
            'data': {
                'detail': [dict(row) for row in aging_data],
                'summary': aging_summary
            }
        })
        
    except Exception as e:
        logger.error(f"Error generating aging report: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/calculate-tax', methods=['POST'])
def calculate_tax():
    """Calculate tax liability for given parameters"""
    try:
        data = request.get_json()
        required_fields = ['income', 'entity_type', 'tax_type']
        
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        calculator = TaxCalculator()
        income = Decimal(str(data['income']))
        entity_type = data['entity_type']
        tax_type = data['tax_type']
        
        if tax_type in ['FIT', 'SIT']:
            calculated_tax = calculator.calculate_federal_income_tax(income, entity_type)
            tax_rate = calculated_tax / income if income > 0 else Decimal('0')
        elif tax_type in ['FICA', 'FUTA', 'SUTA']:
            payroll_taxes = calculator.calculate_payroll_taxes(income)
            calculated_tax = payroll_taxes['total_payroll_tax']
            tax_rate = calculated_tax / income if income > 0 else Decimal('0')
        else:
            # Use provided rate or default
            tax_rate = Decimal(str(data.get('tax_rate', '0.15')))
            calculated_tax = income * tax_rate
        
        return jsonify({
            'success': True,
            'data': {
                'income': float(income),
                'tax_rate': float(tax_rate),
                'calculated_tax': float(calculated_tax),
                'effective_rate': float(tax_rate * 100)  # As percentage
            }
        })
        
    except Exception as e:
        logger.error(f"Error calculating tax: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({'success': False, 'error': 'Internal server error'}), 500


if __name__ == '__main__':
    # Ensure directories exist
    os.makedirs(os.path.dirname(DATABASE_PATH), exist_ok=True)
    
    print("=" * 60)
    print("  TAX LIABILITY TRACKING SYSTEM - BACKEND")
    print("=" * 60)
    print(f"Database: {DATABASE_PATH}")
    print("Starting Flask development server...")
    print("API Documentation:")
    print("  GET  /api/entities - List all tax entities")
    print("  POST /api/entities - Create new tax entity")
    print("  GET  /api/tax-types - List all tax types")
    print("  GET  /api/liabilities - List tax liabilities")
    print("  POST /api/liabilities - Create new liability")
    print("  POST /api/payments - Record tax payment")
    print("  GET  /api/dashboard/summary - Dashboard statistics")
    print("  POST /api/calculate-tax - Calculate tax liability")
    print("=" * 60)
    
    app.run(host='0.0.0.0', port=5000, debug=True)