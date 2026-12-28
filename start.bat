@echo off
chcp 65001 >nul
title ARCO
cd /d "%~dp0"

set PY=
where python >nul 2>nul && set PY=python
if not defined PY where py >nul 2>nul && set PY=py

if not defined PY (
  echo No se encontro Python en este equipo.
  echo Solicite apoyo para instalarlo y vuelva a intentar.
  pause
  exit /b 1
)

echo Iniciando ARCO.
echo No cierre esta ventana mientras use la aplicacion.
start "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:8080/"
%PY% -m http.server 8080
pause