@echo off
cd /d "%~dp0RELAY-codex-local-v2"
set PORT=4177
echo Open http://127.0.0.1:4177 in your browser.
node server.mjs
pause
