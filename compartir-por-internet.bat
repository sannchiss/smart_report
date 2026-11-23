@echo off
chcp 65001 >nul
title SmartReport Enterprise - Compartir por Internet (URL Directa)

echo =====================================================================
echo    SMARTREPORT ENTERPRISE - TÚNEL PÚBLICO SEGURO POR INTERNET
echo =====================================================================
echo.
echo [1/2] Verificando servidor en puerto 3000...
netstat -aon | findstr :3000 | findstr LISTENING >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [AVISO] SmartReport no está iniciado.
    echo Ejecuta primero "iniciar-smartreport.bat" o "npm run start".
    echo.
    pause
    exit /b 1
)
echo [OK] Servidor SmartReport activo.
echo.

echo [2/2] Generando enlace público directo sin pantalla de advertencia...
echo =====================================================================
echo   Copia la URL https://... que aparecerá a continuación:
echo =====================================================================
echo.

ssh -p 443 -R0:localhost:3000 -o StrictHostKeyChecking=no free@a.pinggy.io
pause
