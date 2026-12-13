@echo off
rem Builds the site and serves the built version. The backend must be running on port 4500.
cd /d "%~dp0"
call npm run build
if errorlevel 1 exit /b 1
call npm run preview
