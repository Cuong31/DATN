"""
Script to import SQL file into MySQL database
Run this after MySQL is started
"""
import subprocess
import sys
import os

SQL_FILE = r'd:\vlu\dtb_romania.sql'
DB_NAME = 'hotel_romania'
DB_USER = 'root'
DB_PASSWORD = ''  # Update if you have password

def import_database():
    print("Importing database...")
    print(f"SQL File: {SQL_FILE}")
    print(f"Database: {DB_NAME}")
    
    # Check if SQL file exists
    if not os.path.exists(SQL_FILE):
        print(f"ERROR: SQL file not found at {SQL_FILE}")
        print("Please update SQL_FILE path in this script")
        return False
    
    # Build MySQL command
    if DB_PASSWORD:
        cmd = f'mysql -u {DB_USER} -p{DB_PASSWORD} < "{SQL_FILE}"'
    else:
        cmd = f'mysql -u {DB_USER} < "{SQL_FILE}"'
    
    try:
        # Try to execute
        result = subprocess.run(
            cmd,
            shell=True,
            capture_output=True,
            text=True
        )
        
        if result.returncode == 0:
            print("✅ Database imported successfully!")
            return True
        else:
            print(f"❌ Error importing database:")
            print(result.stderr)
            print("\n💡 Try running manually:")
            if DB_PASSWORD:
                print(f'mysql -u {DB_USER} -p{DB_PASSWORD} < "{SQL_FILE}"')
            else:
                print(f'mysql -u {DB_USER} < "{SQL_FILE}"')
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        print("\n💡 Please import manually using phpMyAdmin or MySQL Workbench")
        return False

if __name__ == '__main__':
    import_database()

