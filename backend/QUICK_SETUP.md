# Quick Setup - MySQL Database

## Bước 1: Khởi động MySQL

**XAMPP:**
1. Mở XAMPP Control Panel
2. Start MySQL service

**Hoặc MySQL riêng:**
```bash
net start MySQL80
```

## Bước 2: Import Database

Mở Command Prompt hoặc PowerShell và chạy:

```bash
mysql -u root < d:\vlu\dtb_romania.sql
```

Nếu có password:
```bash
mysql -u root -p < d:\vlu\dtb_romania.sql
```

## Bước 3: Test Connection

```bash
cd backend
venv\Scripts\Activate.ps1
python test_connection.py
```

Nếu thấy "✅ MySQL connection successful!" → Thành công!

## Bước 4: Chạy Django Server

```bash
python manage.py runserver
```

Server sẽ chạy tại: http://localhost:8000

## Lưu ý

- Database name: `hotel_romania`
- User: `root`
- Password: (trống nếu XAMPP)
- Port: `3306`

Nếu MySQL có password, set environment variable:
```bash
set MYSQL_PASSWORD=your_password
```

## Tài khoản có sẵn trong database

Sau khi import SQL, bạn có thể đăng nhập với:
- Email: `admin@hotelromania.local` / `customer@hotelromania.local`
- Password: (cần set lại vì chỉ có hash placeholder)

Hoặc đăng ký tài khoản mới qua frontend.

