#!/usr/bin/env python3
"""
Tax Liability Tracker - Application Launcher
Simple launcher script for the tax liability tracking web application
"""

import os
import sys
import subprocess
from pathlib import Path

def check_python_version():
    """Check if Python version is 3.8 or higher"""
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print("❌ Python 3.8 or higher is required")
        print(f"   Current version: {version.major}.{version.minor}.{version.micro}")
        return False
    return True

def check_dependencies():
    """Check if required dependencies are installed"""
    required_packages = ['flask', 'pandas', 'flask_cors']
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package)
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print("❌ Missing required dependencies:")
        for package in missing_packages:
            print(f"   - {package}")
        print("\n📦 Install dependencies with:")
        print("   pip install -r requirements.txt")
        return False
    return True

def create_directories():
    """Create necessary directories if they don't exist"""
    directories = [
        Path("database"),
        Path("frontend/static/css"),
        Path("frontend/static/js"),
        Path("frontend/templates")
    ]
    
    for directory in directories:
        directory.mkdir(parents=True, exist_ok=True)

def main():
    """Main launcher function"""
    print("🏛️  Tax Liability Tracker - Application Launcher")
    print("=" * 55)
    
    # Check Python version
    if not check_python_version():
        sys.exit(1)
    
    print("✅ Python version check passed")
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    print("✅ Dependencies check passed")
    
    # Create directories
    create_directories()
    print("✅ Directory structure verified")
    
    # Set environment variables for development
    os.environ['FLASK_ENV'] = 'development'
    os.environ['FLASK_DEBUG'] = '1'
    
    print("\n🚀 Starting Tax Liability Tracker...")
    print("   URL: http://localhost:5000")
    print("   Press Ctrl+C to stop the server")
    print("-" * 55)
    
    try:
        # Change to backend directory and run the app
        backend_path = Path(__file__).parent / "backend"
        os.chdir(backend_path)
        
        # Import and run the Flask app
        sys.path.insert(0, str(backend_path))
        from app import app
        app.run(host='0.0.0.0', port=5000, debug=True)
        
    except KeyboardInterrupt:
        print("\n\n✋ Application stopped by user")
    except ImportError as e:
        print(f"\n❌ Import error: {e}")
        print("   Make sure all files are in the correct location")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error starting application: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()