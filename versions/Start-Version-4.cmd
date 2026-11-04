@echo off
cd /d "%~dp0RELAY-storybook-v4"
set PORT=4178
echo Open http://127.0.0.1:4178 in your browser.
node server.mjs
pause
