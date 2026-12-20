@echo off
echo ==============================================
echo   Starting ReWear Frontend Client...
echo   Port: 5173
echo   URL: http://localhost:5173
echo ==============================================
cd /d "%~dp0client"
call npm.cmd run dev
pause
