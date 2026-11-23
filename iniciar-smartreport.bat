@echo off
chcp 65001 >nul
title SmartReport Enterprise - Servidor Local

echo =====================================================================
echo           SMARTREPORT ENTERPRISE - INICIADOR DEFINITIVO
echo =====================================================================
echo.

cd /d "%~dp0"

:: 1. Verificar si Node.js está disponible
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js no está instalado o no se encuentra en el PATH.
    echo Por favor instala Node.js LTS desde https://nodejs.org/
    pause
    exit /b 1
)

:: 2. Verificar y liberar puerto 3000 si está ocupado por un proceso huérfano
echo [1/3] Verificando estado del puerto 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    if not "%%a"=="" (
        echo [INFO] Liberando puerto 3000 ocupado por el proceso PID %%a...
        taskkill /F /PID %%a >nul 2>nul
    )
)

:: 3. Verificar si el bundle de producción existe
echo [2/3] Verificando compilación de la aplicación...
if not exist ".output\server\index.mjs" (
    echo [INFO] No se encontró el compilado de producción (.output).
    echo [INFO] Compilando Nuxt en modo producción por primera vez (esto tomará ~30 segundos)...
    call npm run build
    if not exist ".output\server\index.mjs" (
        echo [ERROR] La compilación falló. Revisa los errores en la consola.
        pause
        exit /b 1
    )
    echo [OK] Compilación completada con éxito.
) else (
    echo [OK] Compilado de producción listo (.output/server/index.mjs).
)

:: 4. Lanzar servidor en bucle de auto-recuperación (si se cae, se reinicia solo)
echo [3/3] Iniciando servidor de producción de alta disponibilidad...
echo.
echo =====================================================================
echo   Acceso en este equipo:      http://localhost:3000
echo   Acceso desde otros equipos: http://192.168.31.5:3000
echo   (Ambos equipos deben estar en la misma red Wi-Fi o red local)
echo   Para cerrar la aplicación, simplemente cierra esta ventana.
echo =====================================================================
echo.

:: Abrir el navegador automáticamente en 2 segundos
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"

:RUN_LOOP
node scripts/start-server.mjs
set EXIT_CODE=%ERRORLEVEL%

if %EXIT_CODE% neq 0 (
    echo.
    echo [ALERTA] El servidor se detuvo con código %EXIT_CODE%.
    echo [AUTO-RECUPERACIÓN] Reiniciando servicio en 3 segundos...
    timeout /t 3 /nobreak >nul
    goto RUN_LOOP
)

echo [INFO] Servidor cerrado con normalidad.
pause
