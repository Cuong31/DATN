"""
Import SQL file into MySQL database using Python
"""
import pymysql
import os
import sys

# Database configuration
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'charset': 'utf8mb4',
}

SQL_FILE = r'd:\vlu\dtb_romania.sql'
DB_NAME = 'hotel_romania'

def import_database():
    try:
        # Connect to MySQL server
        print("Connecting to MySQL...")
        connection = pymysql.connect(**DB_CONFIG)
        
        with connection.cursor() as cursor:
            # Drop and create database
            print(f"Dropping database {DB_NAME} if exists...")
            cursor.execute(f"DROP DATABASE IF EXISTS {DB_NAME}")
            
            print(f"Creating database {DB_NAME}...")
            cursor.execute(f"CREATE DATABASE {DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            
            # Select database
            cursor.execute(f"USE {DB_NAME}")
            
            # Read and execute SQL file
            print(f"Reading SQL file: {SQL_FILE}")
            if not os.path.exists(SQL_FILE):
                print(f"ERROR: SQL file not found at {SQL_FILE}")
                return False
            
            with open(SQL_FILE, 'r', encoding='utf-8') as f:
                sql_content = f.read()
            
            # Split by semicolon and execute each statement
            print("Executing SQL statements...")
            statements = [s.strip() for s in sql_content.split(';') if s.strip() and not s.strip().startswith('--')]
            
            for i, statement in enumerate(statements):
                if statement:
                    try:
                        cursor.execute(statement)
                        if (i + 1) % 10 == 0:
                            print(f"  Executed {i + 1} statements...")
                    except Exception as e:
                        # Skip errors for some statements (like USE statements)
                        if 'USE' not in statement.upper() and 'DROP DATABASE' not in statement.upper():
                            print(f"  Warning: {str(e)[:100]}")
            
            connection.commit()
            print(f"\n✅ Database {DB_NAME} imported successfully!")
            
            # Show tables
            cursor.execute("SHOW TABLES")
            tables = cursor.fetchall()
            print(f"\n📊 Created {len(tables)} tables:")
            for table in tables:
                print(f"  - {table[0]}")
            
            return True
            
    except pymysql.Error as e:
        print(f"❌ MySQL Error: {e}")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False
    finally:
        if 'connection' in locals():
            connection.close()

if __name__ == '__main__':
    success = import_database()
    sys.exit(0 if success else 1)

