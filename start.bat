@echo off
cd /d "%~dp0"
start "durak-tunnel" .tools\cloudflared.exe tunnel --config .tools\durak-tunnel.yml run
node server.js
pause
