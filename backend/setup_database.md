# Hướng dẫn Setup MySQL Database

## Bước 1: Khởi động MySQL/MariaDB

Nếu dùng XAMPP:
1. Mở XAMPP Control Panel
2. Start MySQL service

Hoặc nếu dùng MySQL riêng:
```bash
# Windows
net start MySQL80

# Hoặc kiểm tra service
services.msc
```

## Bước 2: Import Database

### Cách 1: Dùng MySQL Command Line
```bash
mysql -u root -p < d:\vlu\dtb_romania.sql
```

### Cách 2: Dùng phpMyAdmin (XAMPP)
1. Mở http://localhost/phpmyadmin
2. Tạo database mới: `hotel_romania`
3. Chọn database `hotel_romania`
4. Tab "Import"
5. Chọn file: `d:\vlu\dtb_romania.sql`
6. Click "Go"

### Cách 3: Dùng MySQL Workbench
1. Mở MySQL Workbench
2. Connect to server
3. File → Open SQL Script → Chọn `dtb_romania.sql`
4. Execute

## Bước 3: Cập nhật settings.py

Nếu MySQL có password, cập nhật trong `hotel_backend/settings.py`:
```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'hotel_romania',
        'USER': 'root',
        'PASSWORD': 'your_password',  # Thay đổi ở đây
        'HOST': 'localhost',
        'PORT': '3306',
    }
}
```

## Bước 4: Test Connection

```bash
python manage.py check --database default
```

## Lưu ý

- Database name: `hotel_romania`
- User: `root` (mặc định)
- Password: (trống nếu XAMPP mặc định)
- Port: `3306` (mặc định)

