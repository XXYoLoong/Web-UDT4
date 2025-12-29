@echo off
chcp 65001 >nul 2>&1
title UDT Server
mode con: cols=60 lines=10

cd /d "%~dp0"

python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found
    pause
    exit /b 1
)

set PORT=8000
:CheckPort
netstat -an | findstr ":%PORT%" >nul 2>&1
if errorlevel 1 goto :StartServer

for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":%PORT%" ^| findstr "LISTENING"') do (
    tasklist /FI "PID eq %%a" /FO CSV /NH 2^>nul | findstr /i "python" >nul 2>&1
    if not errorlevel 1 (
        taskkill /PID %%a /F >nul 2>&1
        timeout /t 1 /nobreak >nul
        netstat -an | findstr ":%PORT%" >nul 2>&1
        if errorlevel 1 goto :StartServer
    )
)

set /a PORT+=1
if %PORT% LSS 8100 goto :CheckPort
echo [ERROR] No available port
pause
exit /b 1

:StartServer
cls
echo ========================================
echo   UDT Web Console Server
echo ========================================
echo   Port: %PORT%
echo   URL:  http://localhost:%PORT%
echo ========================================
echo.

start /B python -m http.server %PORT% >nul 2>&1
timeout /t 2 /nobreak >nul
start http://localhost:%PORT%

echo Server running... Press any key to stop.
pause >nul

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%PORT%" ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
echo Server stopped.
timeout /t 2 /nobreak >nul
