"""
Test MySQL connection
"""
import os
import django

# Install PyMySQL before Django setup
import pymysql
pymysql.install_as_MySQLdb()

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from django.db import connection

try:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        result = cursor.fetchone()
        print("✅ MySQL connection successful!")
        print(f"Database: {connection.settings_dict['NAME']}")
        
        # Test if tables exist
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print(f"\n📊 Found {len(tables)} tables:")
        for table in tables[:10]:  # Show first 10
            print(f"  - {table[0]}")
        if len(tables) > 10:
            print(f"  ... and {len(tables) - 10} more")
            
except Exception as e:
    print(f"Connection failed: {e}")
    print("\nPlease:")
    print("1. Start MySQL/MariaDB service (XAMPP Control Panel)")
    print("2. Import database: mysql -u root < d:\\vlu\\dtb_romania.sql")
    print("3. Or use phpMyAdmin to import the SQL file")
    print("\nSee setup_database.md for detailed instructions")

