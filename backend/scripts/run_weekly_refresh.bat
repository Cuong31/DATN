@echo off
setlocal

set PROJECT_DIR=D:\vlu\DATN_Hotel_ROMANIA\DATN_Hotel_ROMANIA\backend
set PYTHON_EXE=%PROJECT_DIR%\venv\Scripts\python.exe

cd /d "%PROJECT_DIR%"
"%PYTHON_EXE%" manage.py refresh_addon_dnn --seed-count 150 --seed-days-back 14 --seed-target-users 30 --epochs 20 --batch-size 64 --records-limit 2000

endlocal
