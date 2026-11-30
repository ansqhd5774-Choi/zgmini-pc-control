@echo off
setlocal EnableExtensions DisableDelayedExpansion

rem Fixed operator-host read-only diagnostic. Do not run on an isolated PC or Runner.
set "NODE=E:\ZGmini\runtime\node.exe"
set "SCRIPT=%~dp0..\..\tools\independent-cas-controller-b-operator-diagnostics.mjs"
set "OUT=%TEMP%\zgmini-controller-b-readonly-%RANDOM%-%RANDOM%.json"

if not exist "%NODE%" (
  echo BLOCKED: required ZGMINI Node runtime is unavailable.
  exit /b 2
)
if not exist "%SCRIPT%" (
  echo BLOCKED: diagnostic source is unavailable. Run this CMD from the repository checkout.
  exit /b 2
)

"%NODE%" "%SCRIPT%" 1>"%OUT%" 2>nul
if errorlevel 1 (
  if exist "%OUT%" type "%OUT%"
  echo Diagnostic exited with a blocked or unverified result.
  echo Log: "%OUT%"
  exit /b 1
)

type "%OUT%"
echo.
echo Read-only diagnostic log: "%OUT%"
echo No installation, policy change, request replay, ACL change, or Writer operation was performed.
exit /b 0
