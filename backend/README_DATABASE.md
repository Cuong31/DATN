# Database Setup - Hotel Romania

## Yêu cầu

1. **MySQL/MariaDB** đã được cài đặt và chạy
   - XAMPP: Start MySQL trong XAMPP Control Panel
   - Hoặc MySQL Server riêng

2. **Database đã được import**
   - File SQL: `d:\vlu\dtb_romania.sql`
   - Database name: `hotel_romania`

## Các bước setup

### Bước 1: Khởi động MySQL

**Nếu dùng XAMPP:**
1. Mở XAMPP Control Panel
2. Click "Start" cho MySQL service
3. Đợi đến khi status chuyển sang "Running"

**Nếu dùng MySQL riêng:**
```bash
# Windows
net start MySQL80
```

### Bước 2: Import Database

**Cách 1: Command Line (Khuyến nghị)**
```bash
# Mở Command Prompt hoặc PowerShell
mysql -u root < d:\vlu\dtb_romania.sql
```

Nếu có password:
```bash
mysql -u root -p < d:\vlu\dtb_romania.sql
```

**Cách 2: phpMyAdmin (XAMPP)**
1. Mở http://localhost/phpmyadmin
2. Click "New" để tạo database
3. Database name: `hotel_romania`
4. Chọn database `hotel_romania`
5. Tab "Import"
6. Chọn file: `d:\vlu\dtb_romania.sql`
7. Click "Go"

**Cách 3: MySQL Workbench**
1. Mở MySQL Workbench
2. Connect to server
3. File → Open SQL Script
4. Chọn `d:\vlu\dtb_romania.sql`
5. Execute (Ctrl+Shift+Enter)

### Bước 3: Cấu hình Django

File `hotel_backend/settings.py` đã được cấu hình sẵn:
- Database: `hotel_romania`
- User: `root`
- Password: (trống - cập nhật nếu có)

Nếu MySQL có password, cập nhật:
```python
'PASSWORD': 'your_password',
```

Hoặc set environment variable:
```bash
set MYSQL_PASSWORD=your_password
```

### Bước 4: Test Connection

```bash
cd backend
venv\Scripts\Activate.ps1
python test_connection.py
```

Nếu thành công, bạn sẽ thấy:
```
✅ MySQL connection successful!
Database: hotel_romania
📊 Found X tables:
  - hotel_profile
  - users
  - room_types
  ...
```

### Bước 5: Chạy Django Server

```bash
python manage.py runserver
```

## Troubleshooting

### Lỗi: Can't connect to MySQL server
- **Giải pháp**: Đảm bảo MySQL service đang chạy
- Kiểm tra: XAMPP Control Panel hoặc `services.msc`

### Lỗi: Access denied
- **Giải pháp**: Kiểm tra username/password trong settings.py
- Mặc định XAMPP: user=`root`, password=`` (trống)

### Lỗi: Unknown database 'hotel_romania'
- **Giải pháp**: Import database trước (Bước 2)

### Lỗi: Table doesn't exist
- **Giải pháp**: Database chưa được import đầy đủ
- Import lại file SQL

## Tạm thời dùng SQLite

Nếu chưa setup MySQL, có thể tạm thời dùng SQLite:
```bash
set USE_MYSQL=false
python manage.py runserver
```

Lưu ý: SQLite sẽ không có dữ liệu từ file SQL, cần tạo lại.

## Models đã được cấu hình

Tất cả models đã được map với database schema:
- `CustomUser` → `users` table
- `RoomType` → `room_types` table
- `Room` → `rooms` table
- `Booking` → `bookings` table
- `Review` → `reviews` table
- `Amenity` → `amenities` table
- `HotelProfile` → `hotel_profile` table

Tất cả models đều có `managed = False` để Django không tạo migrations (dùng database có sẵn).

