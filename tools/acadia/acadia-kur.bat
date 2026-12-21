@echo off
chcp 65001 >nul
title Acadia kurulum
where ollama >nul 2>nul || (
  echo Once Ollama kur: https://ollama.com/download  sonra bu dosyayi yeniden calistir.
  start https://ollama.com/download
  pause
  exit /b 1
)
echo Hizli model indiriliyor (yaklasik 5 GB)...
ollama pull qwen3:8b
echo Guclu model indiriliyor (yaklasik 13 GB)...
ollama pull gpt-oss:20b
echo Bitti.
pause
