# ARCOS

Aplicación web responsive para registrar y dar seguimiento a incidencias laborales de manera privada y local.

## Ejecutar

1. Abra una terminal en la carpeta del proyecto.
2. Ejecute `python -m http.server 8080`.
3. Abra `http://localhost:8080`.

La aplicación usa IndexedDB (`arcos_db`) y no envía información a un servidor.

## Funciones

- Registro e inicio de sesión con tarjeta y PIN local de 4 dígitos.
- Retardos mensuales con máximo de 5.
- Pases intermedios y al final de jornada con máximo diario de 2 horas y mensual de 6 horas.
- Permisos económicos con máximo de 2 por mes y 12 por año.
- Ausencias asociadas a la jornada del usuario.
- Comprobación ante Recursos Humanos mediante estado verde o rojo.
- Navegación por mes y recordatorio de incidencias pendientes.
