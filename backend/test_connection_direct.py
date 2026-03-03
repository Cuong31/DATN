"""
Test MySQL connection directly using PyMySQL
"""
import pymysql

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'hotel_romania',
    'charset': 'utf8mb4',
}

try:
    print("Connecting to MySQL...")
    connection = pymysql.connect(**DB_CONFIG)
    
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        result = cursor.fetchone()
        print("MySQL connection successful!")
        print(f"Database: {DB_CONFIG['database']}")
        
        # Test if tables exist
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print(f"\nFound {len(tables)} tables:")
        for table in tables[:15]:  # Show first 15
            print(f"  - {table[0]}")
        if len(tables) > 15:
            print(f"  ... and {len(tables) - 15} more")
        
        # Test a query
        cursor.execute("SELECT COUNT(*) FROM room_types")
        count = cursor.fetchone()[0]
        print(f"\nTest query successful: Found {count} room types")
            
except Exception as e:
    print(f"Connection failed: {e}")
    print("\nPlease:")
    print("1. Start MySQL/MariaDB service (XAMPP Control Panel)")
    print("2. Import database: mysql -u root < d:\\vlu\\dtb_romania.sql")
    print("3. Or use phpMyAdmin to import the SQL file")
finally:
    if 'connection' in locals():
        connection.close()

