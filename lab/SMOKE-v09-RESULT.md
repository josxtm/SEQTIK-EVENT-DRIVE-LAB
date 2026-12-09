# ZERO Z04 — Resultado smoke v0.9

Estado: MANUAL_SMOKE_PASS / ONE_SHOT_GUARD_PASS / WORKFLOW_RETIRED. Piloto exclusivamente aislado, producción NO_GO.

- Workflow instalado: commit 6d3c75d405f54d544c34e0b28f22fe866f29d8ae, blob 14c3f7596776c868c4a563abdf3445b0949bae4f.
- Ejecución manual #1: https://github.com/josxtm/SEQTIK-EVENT-DRIVE-LAB/actions/runs/48412592158 ; job 148691978580. GitHub devuelve completed/success, los tres pasos success.
- Log real: Issues: read. Inicio observador 2026-12-09T21:44:59.636162+00:00; salida registrada 2026-12-09T21:45:00.8006501Z. Resultado exacto: {"authority":"NONE","count":0,"dispatch":false,"elapsed_ms":1162,"gets":4,"scope":"LAB_ONLY","snapshot_sha256":"44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a","started_utc":"2026-12-09T21:44:59.636162+00:00","state":"OBSERVED"}.
- Ejecución manual #2: https://github.com/josxtm/SEQTIK-EVENT-DRIVE-LAB/actions/runs/48412621410 ; job 148692053439. completed/skipped, sin pasos ejecutados. Control one-shot contrastado en plataforma.
- Parada: retirado archivo .github/workflows/zero-smoke-v09.yml de main en commit b9cb548f9df90cc39d53033c7064e757c184bb86; ausencia comprobada por lectura del commit y original conservado en commit histórico, mismo blob. No equivale a certificar el botón Disable workflow ni la cancelación de un run activo: ambos runs ya estaban completados. No se inició otra ejecución.
- 1162 ms es duración del observador, no latencia evento a runner ni tiempo completo de coordinación. Snapshot vacío, cuatro GET y dos lecturas coincidentes; pendiente comprobar señal real con contenido sintético, edición/borrado y filtro de emisores en GitHub. No se acredita ahorro de cuota ni latencia de activadores.
- Sin uso de Work ni llamadas a IA por el workflow, no se modificaron SEQTIK, agentes ni automatizaciones productivas. No se verificó facturación GitHub.
- Próximo paso: candidato separado para una señal issue_comment autorizada, acotado y con parada verificada antes de ampliar ensayos. No instalado. No producción.
