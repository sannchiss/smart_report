@echo off
chcp 65001 >nul
title SmartReport Enterprise - Compartir con Cloudflare

echo =====================================================================
echo    SMARTREPORT ENTERPRISE - TÚNEL CLOUDFLARE (RÁPIDO Y DIRECTO)
echo =====================================================================
echo.
echo Conectando con los servidores globales de Cloudflare...
echo En unos segundos aparecerá tu enlace: https://....trycloudflare.com
echo.
npx -y untun tunnel http://localhost:3000
pause
