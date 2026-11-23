@echo off
chcp 65001 >nul
title Detener SmartReport Enterprise

echo =====================================================================
echo           DETENER SERVICIO SMARTREPORT (PUERTO 3000)
echo =====================================================================
echo.

set FOUND=0
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    if not "%%a"=="" (
        set FOUND=1
        echo [INFO] Finalizando proceso en puerto 3000 (PID %%a)...
        taskkill /F /PID %%a >nul 2>nul
    )
)

if "%FOUND%"=="1" (
    echo [OK] El servicio ha sido detenido exitosamente.
) else (
    echo [INFO] No se encontró ningún proceso activo en el puerto 3000.
)

echo.
timeout /t 3 >nul
