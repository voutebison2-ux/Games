@echo off
cd /d "%~dp0coop_party"

where pythonw >nul 2>nul
if %errorlevel% equ 0 (
    start "" pythonw coop_party_app.py %*
    exit /b 0
)

where pyw >nul 2>nul
if %errorlevel% equ 0 (
    start "" pyw -3 coop_party_app.py %*
    exit /b 0
)

where python >nul 2>nul
if %errorlevel% equ 0 (
    start "" python coop_party_app.py %*
    exit /b 0
)

echo Python 3.8+ was not found in PATH. Please install Python 3.8 or newer.
pause
exit /b 1