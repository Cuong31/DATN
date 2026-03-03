# Backend Quick Setup (SQLite)

Ứng dụng hiện dùng SQLite, file database mặc định là `backend/db.sqlite3`.

## 1) (Tùy chọn) Tạo database

Nếu chưa có `db.sqlite3`, chạy:
```bash
cd backend
python manage.py migrate
```

## 2) Chạy backend

```bash
cd backend
python manage.py runserver
```

Backend chạy tại: http://localhost:8000

