@echo off
chcp 936 >nul
setlocal
cd /d "%~dp0"
set PORT=8773

echo ========================================
echo   otoko-slot CAREER (SFW)
echo   http://127.0.0.1:%PORT%/
echo   Close this window to stop.
echo ========================================
echo.

set PY="%LOCALAPPDATA%\Programs\Python\Python313\python.exe"
if not exist %PY% set PY="python"

if not exist "index.html" (
  echo [ERROR] index.html not found: %CD%
  pause
  exit /b 1
)

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr LISTENING') do (
  taskkill /PID %%p /F >nul 2>&1
)

start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:%PORT%/"
echo Starting...
echo.
%PY% -m http.server %PORT%
echo.
echo [stopped]
pause
