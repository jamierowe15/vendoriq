@echo off
rem SPDX-License-Identifier: MIT
rem Starts the four local processes in their own windows, then opens both apps.
cd /d "%~dp0\..\.."
start "VendorIQ AI service :8001" cmd /k "cd /d ai-service && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001"
start "VendorIQ API :4000" cmd /k "cd /d server && npm run dev"
start "VendorIQ React :5173" cmd /k "cd /d client && npm run dev"
start "VendorIQ Legal portal :4200" cmd /k "cd /d legal-portal && npm start"
echo  Waiting for the servers to start...
timeout /t 15 >nul
start "" http://localhost:5173
start "" http://localhost:4200/legal/
echo  Started. Close the four windows to stop everything.
