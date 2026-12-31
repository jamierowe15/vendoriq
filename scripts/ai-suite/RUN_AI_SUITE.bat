@echo off
rem SPDX-License-Identifier: MIT
setlocal EnableExtensions
cd /d "%~dp0\..\.."
title VendorIQ AI Suite - setup and checks
set "NOLAUNCH="
if /i "%~1"=="/nolaunch" set "NOLAUNCH=1"
echo.
echo  ==============================================================
echo    VENDORIQ AI SUITE - setup and requirements checklist
echo  ==============================================================
echo.

set "PYEXE="
where py >nul 2>&1 && set "PYEXE=py -3"
if not defined PYEXE where python >nul 2>&1 && set "PYEXE=python"
if not defined PYEXE goto :nopython
%PYEXE% -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" || goto :nopython
where npm >nul 2>&1 || goto :nonode

echo  [1/3] Configuring keys and the Legal portal sign-in...
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\ai-suite\configure.ps1" || goto :fail

echo  [2/3] Preparing the Python AI service...
if not exist "ai-service\.venv\Scripts\python.exe" (%PYEXE% -m venv ai-service\.venv || goto :fail)
"ai-service\.venv\Scripts\python.exe" -m pip install --upgrade pip -q
"ai-service\.venv\Scripts\python.exe" -m pip install -r ai-service\requirements.txt -q || goto :fail

echo  [3/3] Running every check (first run installs packages: a few minutes)...
"ai-service\.venv\Scripts\python.exe" scripts\ai-suite\checklist.py
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" (echo  ALL CHECKS PASSED. Report: docs\ai-suite\CHECKLIST.md) else (echo  SOME CHECKS FAILED. See docs\ai-suite\CHECKLIST.md and reports\ai-suite-run.log)
if defined NOLAUNCH (endlocal & exit /b %RC%)

echo.
echo  Before starting: run database\06-onboarding.sql in SSMS once (see docs\ai-suite\SETUP.md).
choice /C YN /M " Start the AI service, API, React app and Legal portal now"
if errorlevel 2 goto :done
call scripts\ai-suite\start_all.bat
goto :done

:nopython
echo  [ERROR] Python 3.10 or newer is required: https://www.python.org/downloads/ (tick "Add python.exe to PATH").
set "RC=1"
goto :done
:nonode
echo  [ERROR] Node.js 22 is required: https://nodejs.org
set "RC=1"
goto :done
:fail
echo  [ERROR] Setup failed. See the messages above.
set "RC=1"
:done
if defined NOLAUNCH (endlocal & exit /b %RC%)
pause
endlocal & exit /b %RC%
