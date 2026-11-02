@echo off
cd /d "%~dp0RELAY-visual-v3"
set PORT=4175
echo Open http://127.0.0.1:4175 in your browser.
node server.mjs
pause
