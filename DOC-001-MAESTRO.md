# DOC-001 · ARCO 2.0

Agenda privada para seguimiento de incidencias laborales y comprobación ante RH. Cada tarjeta tiene su propio historial en arcos_db, con almacenes usuarios e incidencias. La interfaz clara se adapta a móvil y escritorio.

## Registro

- Mes local actual únicamente. Retardos y pases toman la fecha del sistema al crear. Permisos y ausencias permiten elegir el día del mes. Las ediciones se limitan al mes actual. Se permite comprobar y eliminar con confirmación incluso en meses anteriores. La eliminación incluye registros comprobados.
- R admite cinco por mes. Se suma con Registrar y se resta eliminando la fila elegida. Sin comprobación.
- PS intermedio computa desde la salida hasta el regreso. PS final computa hasta el fin de turno. Debe estar dentro de la jornada y no solaparse con otro pase. Se redondea cada duración hacia arriba en medias horas. Se rechaza el exceso de dos horas diarias o seis al mes. Se admiten múltiples pases por día.
- Turnos de lunes a viernes, fin de semana, nocturno A (lunes, miércoles y viernes) y nocturno B (martes, jueves y sábado). En turnos que cruzan medianoche se comprueba el día de inicio del turno. El pase completo cuenta en la fecha real de salida.
- PE admite dos por mes y doce por año. A requiere día de jornada. Una fecha solo admite un PE o una A.
- El historial conserva el horario vigente al registrar. Los cambios se aplican solo a nuevas incidencias. Los datos antiguos se conservan sin recalcular sus totales.

## Seguimiento y seguridad

Historial unificado por mes, filtros por tipo y pendientes, orden cronológico en ambos sentidos y resumen anual. Solo al entrar se muestra la lista de pendientes de RH. Sin fecha de comprobación, vencimiento ni notificaciones externas.

PIN de seis cifras diferente de la tarjeta. Migración tras validar el anterior. Cambio con PIN actual. Cierre a los quince minutos de inactividad por pestaña. Verificador PBKDF2-SHA256 con sal aleatoria y 600000 iteraciones. Respaldo individual AES-GCM de 256 bits con clave derivada de contraseña independiente. La restauración valida integridad, formato y tarjeta antes del reemplazo transaccional.

Aplicación instalable por HTTPS. La caché conserva la interfaz y los recursos estáticos. Los datos de trabajo permanecen en el navegador.
