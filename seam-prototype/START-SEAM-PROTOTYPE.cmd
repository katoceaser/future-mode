@echo off
cd /d "%~dp0"
start "Seam prototype server" /min node serve.mjs 4391
timeout /t 1 /nobreak >nul
start "" http://127.0.0.1:4391/
