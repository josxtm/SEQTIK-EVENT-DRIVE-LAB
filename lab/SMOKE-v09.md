# ZERO Z04 — Prueba manual v0.9

PILOT_AUTHORIZED / MANUAL_SMOKE_INSTALLED / PLATFORM_NOT_TESTED. Jose autorizó exclusivamente piloto aislado, sin modificar producción ni activar agentes. Workflow instalado en commit 6d3c75d405f54d544c34e0b28f22fe866f29d8ae, blob 14c3f7596776c868c4a563abdf3445b0949bae4f; contenido exacto releído. Variante de transporte reducida, distinta del ZIP original v0.8. Pruebas locales Python 13/13 OK con fixtures, fuente smoke.py SHA256 c91be5a0b601e1459f288b1bf27c3e06919b0377fbd5da0202e25ead946eb108. No prueba de Actions, no incremento de contador por ejecución remota inexistente.

## Alcance
- Solo workflow_dispatch, main, repo ID 1490474731, emisor josxtm ID 5718144 (actor/sender), primera ejecución y primer intento. Filtro previo al runner y comprobación Python. La primera ejecución puede consumir la oportunidad aun si se omite o falla; no reintentar ni resetear sin revisión.
- Timeout dos minutos, cuatro GET máximo hacia issue #1 ID 6906338941, doble snapshot y hash, sin publicar cuerpos, token GitHub efímero, permissions issues:read. Sin checkout, PAT, secretos adicionales, IA, escritura, activación de agentes o trigger por comentario. No evalúa semántica ni dependencias. API simulada localmente, no medición real aún.
- No se dispone de acción de dispatch/cancel/disable desde este conector. Operación manual por Jose en Actions. Tras ejecutar, inspeccionar run y log, comprobar state OBSERVED, authority NONE, dispatch false, gets 4; si falla, detener. Para parar: cancelar run si activo y Disable workflow en menú de Actions; comprobar estado, no instalar siguiente workflow hasta verificar parada. Límite de una ejecución como mitigación, no prueba de parada en plataforma. No habilitar issue_comment todavía.

Producción NO_GO; ningún cambio de SEQTIK, horarios, agentes ni permisos. Sin Work. No estimar ahorro todavía.
