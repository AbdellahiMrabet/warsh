@echo off
rem One-time setup of the frontend on Windows
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download version 18 or newer from https://nodejs.org
  exit /b 1
)

if not exist .env copy .env.example .env >nul

call npm install
if errorlevel 1 (
  echo npm install failed.
  exit /b 1
)

echo.
echo Frontend ready.
echo   start-dev.bat   starts the development server (http://localhost:5173)
echo   start-prod.bat  builds the site and serves the built version (http://localhost:4173)
