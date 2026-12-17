DOC-001-MAESTRO-Copilot: Agenda Web de Control de Incidencias

## Recuerda: 
- esta pagina será utilizada en dispositivos personales, nadie comparte computadora para revisar su agenda.
- nadie tiene conocimientos de informatica, no inspeccionar una pagina.
- los datos deben ser estrictamente de prueba ya que no vamos a espera un mes, deben borrarse. 
- el usuario creara uno nuevo con su propia tarjeta y contraseña
- la nevegacion de la pagina no permite registrar incidencia fura del mes corriente. 
- quiero conservar el sistema sencillo sin backend para la prueba con 5 persona y para la masiva pasamos a un backend
- La implementación de la beta no debe modificar la lógica principal de ARCOS innecesariamente.
- Lo ideal es desarrollar el control de evaluación en un módulo JavaScript independiente, que interactúe con app.js.
- De esa manera, cuando incorporemos el backend, podremos sustituir el mecanismo de control sin reconstruir toda la aplicación.

## TAREA: Crear la primera version beta de ARCOS,  con las siguientes reglas.
- Mostrar un Mensaje emergente que se llamara desde este momento "MB"
- MB debe de aparecer antes del login con el  mensaje  mostrado abajo.
- MB tomará la fecha del sistetema la primera vez que se ejecute y la compará con las fechas del sistema en cada login.
- los días restantes deberían actualizarse automáticamente.
- crear para la version beta una tarjeta con numero cero "0" y  la contraseña la crea el usuario.
- MB mostrara además " tiempo de prueba termina en 7 dias"
- La pagina sera accesible hasta el dia 7 de prueba.
- El periodo de siete días pertenece al a toda la versión beta.
- Codificar la fecha de inicio y fin de la prueba que durara 7 dias. 
- Al septimo dia borrar el historial de uso para que pueda instalar la actualización.
- La pagina se bloqueará al terminar el plazo.
-  Crear beta.js con las siguientes responsabilidades:
    - Contener la fecha de vencimiento.
    - Calcular el tiempo restante utilizando la fecha del dispositivo.
    - Gestionar la aparición de MB.
    - Comprobar el vencimiento.
    - Bloquear la aplicación.
    - Ejecutar la eliminación de los datos de prueba.
    - Que beta.js actúe antes de permitir el inicio normal de ARCOS.

- mensaje:
### ARCOS | Versión Beta

Bienvenido a ARCOS.

Esta es una versión beta de prueba, disponible durante un periodo limitado de **7 días**.

**Tiempo restante: 7 días**

Durante este periodo podrás explorar las funcionalidades de ARCOS y registrar incidencias utilizando exclusivamente información ficticia.

**IMPORTANTE**

Al finalizar el periodo de evaluación:

- El acceso a ARCOS quedará bloqueado.
- Todas las tarjetas, contraseñas y registros de prueba serán eliminados.
- Será necesario instalar la actualización correspondiente para continuar utilizando la aplicación.

**No introduzcas información personal ni datos que necesites conservar.**

**[Aceptar y continuar]**

### para la futura V 1.1

- las funciones que guardan las incidencias no verifican que la fecha corresponda al mes actual.


## NOTA: son sinonimos es este documento colega, usuario, trabajador
Permiso Economico = PE, Ausencia = A, Pase de SAlida = PS, Retardo = R


las horas en PS se suman en fracciones de 0.5 1.0 1.5 2.0 
el PIN/contraseña de 4 dígitos es un bloqueo local rápido
La fecha se captura por el usuario en PE y A, se registra automatica en R y PS

1. Descripción del Proyecto, Nombre del proyecto: 
Agenda para el registro, control y seguimiento de incidencias laborales. "ARCOS"
Alcance de usuarios: Herramienta de uso interno exclusivo para el titular y sus colegas. 
No está dirigida al público en general ni tiene fines comerciales o de producción masiva.
Privacidad y aislamiento de datos: Cada trabajador gestiona su propia información de forma independiente; ningún usuario puede visualizar ni modificar los registros de otras personas.
No se solicitan datos personales.
No se guardan datos en el servidor, toda informacion en su telefono o computadora con IndexedDB.

Principio de diseño: La simplicidad prima sobre la cantidad de funciones; el registro de cualquier incidencia debe completarse en pocos clics.

2. Objetivo y Problema a ResolverProblema actual: 
Los trabajadores olvidan comprobar sus incidencias ante Recursos Humanos en tiempo y forma, lo que provoca descuentos directos en su nómina.

Objetivo: Permitir que cada trabajador monitoree sus propias incidencias acumuladas y dé seguimiento puntual a su comprobación ante Recursos Humanos.

3. Arquitectura y TecnologíaPlataforma: Portal web responsive accesible desde navegador web (computadora y dispositivos móviles).
Enfoque de desarrollo: Producto Mínimo Viable (MVP) pequeño, funcional y con captura manual de datos.

4. Criterios y Reglas de NegocioDerechos y límites por trabajadorRetardos: 
Máximo 5 retardos al mes (R).
Horas de permiso de salida (PS): Máximo 6 horas al mes, utilizables durante la jornada laboral o al final de la misma, con un límite máximo de 2 horas por día.
Permisos Económicos (PE): Máximo 12 días al año, con un tope de 2 días por mes.
Ausencias (Faltas) (A): El trabajador puede ausentarse en días de su jornada laboral, pero debe comprobar la causa ante Recursos Humanos.
Reglas de cálculo automático en los pases de salida al final de la jornada, el sistema debe calcular automáticamente las horas tomadas comparando la hora de salida registrada contra la hora de salida normal configurada en el horario de trabajo del usuario.
En los pases de salida intermedios, el sistema calcula la duración entre la hora de salida y la hora de regreso.
Las horas de pase de salida intermedio de jornada y de al final de jornada se suman en el total del mes.

5. Requerimientos Funcionales (Acciones de Registro):
5.1 El usuario ingresa con login y contrasena que debera ser de 4 numero, que no deben ser iguales a su tarjeta de checar.
5.2 El sistema debe permitir al usuario: Registrar retardos mediante un botón directo de "Sumar retardo" y "boton restar retardo"
5.3 Registrar pase de salida intermedio (dentro de la jornada), capturando hora de salida y hora de regreso, fecha del sistema.
5.4 Registrar pase de salida al final de la jornada, capturando  hora de salida (calculando el tiempo respecto a su horario normal). fecha del sistema.
5.5 Registrar permisos económicos, capturando la fecha correspondiente.
5.6 Registrar ausencias en cualquier día correspondiente a su jornada laboral, capturando la fecha.
5.7 Marcar el estado de comprobación ante Recursos Humanos para cada incidencia.

6. Datos Mínimos del Trabajador y de los RegistrosPerfil del trabajadorNúmero de tarjeta de checar.
Contrasena para el login.
Jornada de trabajo (opciones: Lunes a Viernes, Fin de Semana, Nocturno A, Nocturno B).
Horario de trabajo: Hora de entrada y hora de salida habitual.
Indicador de comprobación en registrosEtiqueta Verde: Incidencia ya comprobada ante Recursos Humanos (Sí).Etiqueta Roja: Incidencia pendiente de comprobar ante Recursos Humanos (No).

7. Visión de la Interfaz (Vista Principal en Una Sola Página)
7.1 La pantalla principal mostrara un un recordatorio automatico en pantalla emergente de "tienes incidencias por comprobar" en caso de etiqueta roja en el mes corriente. 
7.2 recordatorio automatico se se cierra con un clic en cualquier parte de la pantalla.
7.3 Contadores.
Contador de retardos (R) mostrando  0 / 5 donde 0 son los acumulados en el mes. 
Contador del total de horas de pase de salida (PS) mostrando solo el acumulado en el mes.
Contador de ausencias (A) acumuladas mostrando solo el acumulado tomado en el mes.
Contador de permiso economico (PE) mostrando el acumulado en el año  y el acumulado en el mes corriente. 

Listado de pase de salida (PS), mostrando fecha y las horas tomadas en cada día (calculadas contra el horario normal) y su etiqueta de comprobación (Verde = Sí / Roja = No).
Listado detallado de horas tomadas de en el mes (desglosado por día y cantidad de horas).
Listado de días de Permiso Económico (PE) tomados en el mes, con su indicador de comprobación.
Listado de fechas de ausencias registradas en el mes, con su indicador de comprobación.
7.4 En navegación contenedor nav, mostrar el mes y año, inicia en fecha del sistema.

8. Exclusiones (Fuera del Alcance del MVP)El sistema NO incluye:Inteligencia Artificial (IA).Conectividad Bluetooth.Chat interno.Videollamadas.Generación automática de archivos PDF.

9. Registro del usuario:
9.1 registro con captura jornada, 
9.2 captura numero de tarjeta de chacar, 
9.3 captura horario de trabajo habitual, 
9.4 crea contrasena
9.5 mensaje de "No se solicitan datos personales.No se guardan datos en el servidor, toda informacion en su telefono o computadora".
9.6 login solicita numero de tarjeta de checar y contrasena


10. Decisiones Clave del ProyectoLos datos se registrarán de forma manual por cada usuario.
El acceso se realizará exclusivamente mediante navegador web.
Se priorizará la facilidad de uso y rapidez sobre funciones complejas.
Se iniciará con un MVP pequeño y funcional, garantizando la privacidad individual de cada cuenta.

