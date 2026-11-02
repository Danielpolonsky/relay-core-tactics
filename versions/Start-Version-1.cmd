@echo off
cd /d "%~dp0RELAY-claude-v1"
set PORT=4176
echo Open http://127.0.0.1:4176 in your browser.
node server.mjs
pause
