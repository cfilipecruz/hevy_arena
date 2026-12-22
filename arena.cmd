@echo off
setlocal
cd /d "%~dp0"
set /p NODE_PIN=<.node-version
set "NODE_HOME=%CD%\.tools\node-v%NODE_PIN%-win-x64"
if not exist "%NODE_HOME%\node.exe" (
  echo Install the pinned Node archive as described in README.md.
  exit /b 1
)
set "PATH=%NODE_HOME%;%PATH%"
set "WRANGLER_SEND_METRICS=false"
call "%NODE_HOME%\npm.cmd" %*
exit /b %errorlevel%
