@echo off
cd /d "%~dp0game"

where python >nul 2>nul
if %errorlevel% equ 0 (
    start "" "http://127.0.0.1:8765/index.html"
    python -m http.server 8765 --bind 127.0.0.1
    exit /b 0
)

start "" "%~dp0game\index.html"
exit /b 0
