@echo off
setlocal
set PYTHONUTF8=1
cd /d "%~dp0"
if "%~1"=="" (
  set /p PR_SERVER=Host URL (e.g. http://192.168.1.10:54560): 
) else (
  set PR_SERVER=%~1
)
if "%~2"=="" (
  set /p PR_ROOM=Room ID (default COOP-MAIN): 
) else (
  set PR_ROOM=%~2
)
if "%PR_ROOM%"=="" set PR_ROOM=COOP-MAIN
if "%~3"=="" (
  set /p PR_PLAYER=Player Name: 
) else (
  set PR_PLAYER=%~3
)
python -m server.lock_agent --server "%PR_SERVER%" --room "%PR_ROOM%" --player "%PR_PLAYER%"
endlocal
