@echo off
setlocal
set PYTHONUTF8=1
cd /d "%~dp0"
python -m server.app --open-browser
endlocal
