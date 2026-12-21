@echo off
chcp 65001 >nul
title Acadia
cd /d "%~dp0..\.."
if "%SUPABASE_SERVICE_ROLE_KEY%"=="" (
  echo SUPABASE_SERVICE_ROLE_KEY tanimli degil. tools\acadia\KURULUM.md dosyasindaki 3. adima bak.
  pause
  exit /b 1
)
where ollama >nul 2>nul || (
  echo Ollama kurulu degil: https://ollama.com/download
  pause
  exit /b 1
)
start "" /min ollama serve
node tools\acadia\sunucu.js
pause
