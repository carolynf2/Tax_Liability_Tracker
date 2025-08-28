# Tax Liability Tracking & Reporting Web Application

A comprehensive web-based system for tracking tax liabilities, managing payments, and generating detailed reports. Built with modern web technologies including HTML5, CSS3, JavaScript, and Python Flask.

## 🎯 Features

### 📊 Dashboard & Analytics
- **Real-time Dashboard** - Overview of all tax obligations, entities, and payment status
- **Interactive Charts** - Visual representation of liabilities by category and payment trends
- **Key Performance Indicators** - Total liabilities, overdue amounts, upcoming obligations
- **Quick Access** - Recent liabilities and urgent action items

### 🏢 Tax Entity Management
- **Multi-Entity Support** - Manage individuals, corporations, partnerships, LLCs, S-Corps
- **Complete Profiles** - Contact information, tax IDs, fiscal year details
- **Entity Dashboard** - Consolidated view of all liabilities per entity
- **Search & Filter** - Quick access to specific entities

### 💰 Tax Liability Tracking
- **Comprehensive Records** - Federal, state, local, sales, payroll, property taxes
- **Automatic Calculations** - Built-in tax calculation algorithms
- **Period Management** - Track quarterly, annual, and monthly obligations
- **Status Tracking** - Calculated, Filed, Paid, Overdue statuses

### 💳 Payment Management
- **Payment Recording** - Track all tax payments with full allocation details
- **Multiple Methods** - Support for checks, ACH, wire transfers, credit cards
- **Payment History** - Complete audit trail of all transactions
- **Balance Tracking** - Real-time balance updates and payment allocation

### 📅 Tax Calendar
- **Due Date Tracking** - Never miss a tax deadline
- **Event Management** - Filing dates, payment dates, estimated payments
- **Visual Calendar** - Monthly view with all tax obligations
- **Automated Reminders** - Configurable advance notifications

### 📈 Advanced Reporting
- **Aging Reports** - Detailed liability aging analysis with charts
- **Tax Summary Reports** - Comprehensive overviews by entity and type
- **Payment History** - Transaction reports and trends
- **Export Capabilities** - PDF and Excel export functionality

### 🧮 Tax Calculator
- **Multi-Entity Calculations** - Support for different entity types
- **Federal & State Taxes** - Income tax calculations with current rates
- **Payroll Tax Calculator** - FICA, FUTA, SUTA calculations
- **Real-time Results** - Instant calculations with detailed breakdowns

## 🛠️ Technology Stack

### Frontend
- **HTML5** - Semantic markup and modern web standards
- **CSS3** - Responsive design with custom CSS framework
- **JavaScript (ES6+)** - Modern JavaScript with classes and modules
- **Chart.js** - Interactive data visualization
- **Font Awesome** - Professional icon library

### Backend
- **Python 3.8+** - Modern Python with type hints
- **Flask** - Lightweight web framework
- **SQLite** - Embedded database for data storage
- **Pandas** - Data analysis and manipulation
- **REST API** - Full JSON API for all operations

### Architecture
- **Single Page Application (SPA)** - Dynamic content loading
- **Responsive Design** - Mobile-first responsive layout
- **RESTful API** - Clean API design with proper HTTP methods
- **Model-View-Controller** - Organized code structure

## 📁 Project Structure

```
tax_liability_tracker/
├── backend/
│   └── app.py                 # Flask application and API endpoints
├── frontend/
│   ├── templates/
│   │   └── index.html         # Main application template
│   └── static/
│       ├── css/
│       │   └── styles.css     # Application styling
│       └── js/
│           ├── app.js         # Core application logic
│           └── reports.js     # Reporting functionality
├── database/
│   └── schema.sql            # Database schema and setup
├── requirements.txt          # Python dependencies
└── README.md                # This documentation
```

## 🚀 Installation & Setup

### Prerequisites
- Python 3.8 or higher
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Git (for cloning the repository)

### Quick Start
1. **Clone or Download the Project**
   ```bash
   git clone <repository-url>
   cd tax_liability_tracker
   ```

2. **Install Python Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Initialize Database**
   The database will be automatically created when you first run the application.

4. **Start the Application**
   ```bash
   cd backend
   python app.py
   ```

5. **Open in Browser**
   Navigate to `http://localhost:5000` in your web browser.

### Development Setup
For development with auto-reload:
```bash
export FLASK_ENV=development  # On Windows: set FLASK_ENV=development
export FLASK_DEBUG=1         # On Windows: set FLASK_DEBUG=1
python app.py
```

## 📖 User Guide

### Getting Started
1. **Add Tax Entities** - Start by adding the individuals or businesses you're tracking
2. **Configure Tax Types** - Default tax types are included, customize as needed
3. **Create Liabilities** - Add tax obligations with due dates and amounts
4. **Record Payments** - Track payments as they're made
5. **Generate Reports** - Use the reporting tools for analysis

### Dashboard Overview
The main dashboard provides:
- **Summary Statistics** - Total entities, liabilities, and overdue amounts
- **Recent Activity** - Latest liabilities and payments
- **Visual Charts** - Liability distribution and payment trends
- **Upcoming Items** - Due soon notifications

### Managing Tax Entities
- **Create Entity** - Use the "Add Entity" button in the Entities section
- **Entity Types** - Choose from Individual, Corporation, Partnership, LLC, S-Corp
- **Required Information** - Entity name, type, and tax ID number
- **Optional Details** - Address, contact info, incorporation date, fiscal year

### Working with Liabilities
- **Auto-Calculation** - Tax amounts calculated automatically based on income and entity type
- **Manual Override** - Enter specific amounts when needed
- **Status Tracking** - Monitor from calculated through paid status
- **Bulk Operations** - Filter and manage multiple liabilities

### Recording Payments
- **Payment Allocation** - Automatic allocation to interest, penalties, then principal
- **Multiple Methods** - Support for various payment types
- **Reference Tracking** - Store check numbers, confirmation codes
- **Balance Updates** - Automatic balance adjustments

### Using Reports
- **Aging Analysis** - See which liabilities are overdue and by how much
- **Visual Charts** - Doughnut charts showing aging distribution
- **Detailed Tables** - Complete breakdowns with entity and tax type information
- **Export Options** - Generate PDF or Excel reports (in development)

## 🔧 Configuration

### Tax Rates
Default tax rates are configured in the database. To modify:
1. Access the `tax_types` table in the database
2. Update the `tax_rate` field for specific tax types
3. Restart the application to apply changes

### Database Location
By default, the SQLite database is created in:
```
tax_liability_tracker/database/tax_tracker.db
```

To change the location, modify the `DATABASE_PATH` variable in `backend/app.py`.

### Customization Options
- **Tax Types** - Add custom tax types in the database
- **Entity Types** - Modify entity types in the schema
- **Calculation Rules** - Update tax calculation logic in the backend
- **UI Colors** - Customize colors in the CSS file

## 📊 API Reference

### Entities
- `GET /api/entities` - List all tax entities
- `POST /api/entities` - Create new tax entity
- `GET /api/entities/{id}` - Get specific entity details

### Tax Types
- `GET /api/tax-types` - List all available tax types

### Liabilities
- `GET /api/liabilities` - List tax liabilities (with optional filters)
- `POST /api/liabilities` - Create new tax liability
- `GET /api/liabilities/{id}` - Get liability details with payments and filings

### Payments
- `POST /api/payments` - Record new payment

### Dashboard
- `GET /api/dashboard/summary` - Get dashboard summary statistics

### Calendar
- `GET /api/calendar/events` - Get tax calendar events

### Reports
- `GET /api/reports/liability-aging` - Generate aging report

### Calculator
- `POST /api/calculate-tax` - Calculate tax liability

## 🎨 Customization

### Styling
The application uses a custom CSS framework with CSS variables for easy customization:
- **Colors** - Modify color variables in `:root` selector
- **Layout** - Adjust spacing and sizing variables
- **Typography** - Change font families and sizes
- **Components** - Customize individual component styles

### Adding Features
1. **Backend** - Add new API endpoints in `app.py`
2. **Frontend** - Add corresponding JavaScript functions
3. **UI** - Update HTML templates and CSS as needed
4. **Database** - Modify schema if new data structures are needed

## 🔒 Security Considerations

### Data Protection
- All user input is validated on both frontend and backend
- SQL injection protection through parameterized queries
- XSS protection through proper data sanitization

### Deployment Security
For production deployment:
- Change the Flask secret key
- Use environment variables for sensitive configuration
- Enable HTTPS
- Implement user authentication
- Add rate limiting and input validation

## 🚀 Deployment

### Development Server
The included Flask development server is suitable for testing and development.

### Production Deployment
For production, consider:
- **Gunicorn** - Python WSGI HTTP Server
- **Nginx** - Reverse proxy and static file serving
- **PostgreSQL** - More robust database for production
- **Docker** - Containerized deployment

Example production setup:
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## 🧪 Testing

### Manual Testing
1. Start the application
2. Test each major feature:
   - Entity creation and management
   - Liability tracking and calculations
   - Payment recording and allocation
   - Report generation
   - Tax calculator functionality

### Automated Testing
Basic test framework is included:
```bash
pip install pytest pytest-flask
pytest tests/
```

## 🤝 Contributing

To contribute to this project:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Development Guidelines
- Follow PEP 8 for Python code
- Use modern JavaScript (ES6+)
- Maintain responsive design
- Add comments for complex logic
- Update documentation for new features

## 📞 Support

### Troubleshooting
- **Database Issues** - Check file permissions and disk space
- **Import Errors** - Verify all dependencies are installed
- **Browser Issues** - Clear cache and check console for errors
- **Calculation Errors** - Verify tax rates and entity types

### Common Issues
1. **Port Already in Use** - Change port in `app.py` or stop other services
2. **Database Locked** - Close any database browsers or other connections
3. **JavaScript Errors** - Check browser console and ensure all scripts are loaded

## 📄 License

This project is provided for educational and professional use. See LICENSE file for details.

## 🗓️ Roadmap

### Planned Features
- **User Authentication** - Multi-user support with role-based access
- **Advanced Reporting** - More report types and scheduling
- **Integration APIs** - Connect with accounting software
- **Mobile App** - Native mobile applications
- **Advanced Analytics** - Predictive analysis and trends
- **Audit Trail** - Comprehensive change tracking
- **Document Management** - File attachments and storage
- **Notifications** - Email and SMS reminders

### Version History
- **v1.0** - Initial release with core functionality
- **v1.1** - Enhanced reporting and tax calculator
- **v1.2** - Responsive design improvements
- **v2.0** - Multi-user support and advanced features (planned)

---

**Built with ❤️ for better tax management**  
**Version**: 1.0  
**Last Updated**: August 2025