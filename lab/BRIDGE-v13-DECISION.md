# EVENT DRIVE ZERO v1.3 — Viabilidad del puente de activación
Fecha: 2026-12-09. Estado: OBSERVER_PROVEN / EXTERNAL_AGENT_WAKE_NOT_PROVEN / NO_GO_PRODUCTION.

## Evidencia de partida
Releído lab/EVENT-v12-RESULT.md. Cinco señales originales válidas, media aproximada 10.734 s comentario→resultado; dos negativas omitidas y una repetición detectada. Workflow retirado. No se repiten ensayos de transporte: no resuelven el cuello de botella de activación de agentes.

## Investigación de mecanismos oficiales
1. Eventos GitHub en ChatGPT: https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt y https://help.openai.com/en/articles/11145903-connecting-github-to-chatgpt . Tareas por evento se ejecutan en Work; actividad PR compatible, no se acredita issue_comment de issue ordinaria. No equivale a despertar una tarea existente sin consumo de Work.
2. Correo propio de dot: novedad anunciada el 8 de diciembre de 2026, https://help.openai.com/en/articles/6825453-chatgpt-release-notes . Despliegue inicial Pro/Business; Plus posterior según https://help.openai.com/bs-ba/articles/20001732-set-up-and-use-your-dots-email . Solo admite instrucciones desde correo de la cuenta propietaria según https://help.openai.com/en/articles/20001732-set-up-and-use-your-dots-email . No se acredita disponibilidad en Jose/Javi ni automatización de correo admitida para sus cuentas. No suplantar remitente, almacenar credenciales, activar correo o enviar mensajes de prueba sin permiso. Incluso con correo no se demuestra despertar una tarea concreta de Codex o continuidad de hilo. La documentación general de dot y las notas nuevas difieren por despliegue; priorizar anuncio fechado y FAQ específica.
3. Dots y cuota: https://help.openai.com/en/articles/20001530-getting-started-with-your-dot . El trabajo delegado a Work/Codex en Plus consume sus límites; correo no garantiza cuota cero.
4. Codex programático: https://developers.openai.com/blog/codex-as-a-platform y https://developers.openai.com/api/docs/guides/agents-api/overview . Integración oficial en aplicaciones propias, sesiones propias y credenciales API; no evidencia de control de sesiones existentes CODEXJAV. No activar ni contratar API. No afirmar coste cero.
5. Capacidades de este chat: ejecución inmediata de tarea existente solicitada por usuario y notificación a padre configurado son acciones contextuales, no endpoints públicos para Actions. Consulta de catálogo de fuentes de eventos devuelve HTTP404 Action not found; no atribuirlo a plan/cuota. No se invocaron acciones de ejecución ni notificación.

## Decisión provisional
ZERO-OBSERVER: viable técnicamente como observador determinista aislado; no aprobado para producción. ZERO-BRIDGE: no acreditado para agentes actuales sin Work. No cambiar horarios, tareas, cuentas ni reemplazar agentes por API. No presentar velocidad del observador como reducción real de espera.

Alternativa compatible con restricciones: diseño offline de un resumen de cambios/dependencias para que los agentes existentes lo consulten al comenzar su ciclo ordinario; NO instalarlo ni modificar sus instrucciones sin aprobación. Puede reducir trabajo de lectura y razonamiento repetitivo, pero no adelanta el ciclo. Comparar número de consultas, tamaño de entradas y decisiones pendientes mediante replay; duración del modelo y cuota real necesitarían ensayo posterior autorizado. Mantener SYNC y plan maestro como autoridades; la salida ZERO es advisory/authority NONE/dispatch false. No tratar comentario, hash ni actor compartido como autorización.

Siguiente hito: propuesta ECO de resumen compacto, medir contra historial real en lectura, sin iniciar tareas. Reabrir ruta de correo cuando disponibilidad real y autenticación por propietario estén acreditadas, con autorización específica separada para cualquier prueba de agente. Z04 observador parcial; Z05 rendimiento de transporte medido, ahorro real no; Z06 auditoría pendiente; Z07 NO_GO.

Sin nuevas ejecuciones, mensajes a agentes, workflows, cambios productivos, secretos ni compra. Documento de investigación, no ZIP ni copia privada certificada.
