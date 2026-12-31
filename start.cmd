@echo off
cd /d "%~dp0" || exit /b 1
docker compose up --build --wait --wait-timeout 180 || exit /b 1
echo http://127.0.0.1:4281/
start "" "http://127.0.0.1:4281/"
