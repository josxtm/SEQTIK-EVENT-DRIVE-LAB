# ZERO Z04 — Control de repetición v1.2 y dictamen provisional

Estado: DUPLICATE_CONFLICT_OBSERVED / WORKFLOW_RETIRED. Piloto aislado autorizado. Producción NO_GO.

Workflow commit 92a6cf22fa0a801a2abbc434ec2d9c09dcd25e33, blob 05dfff4be1d131a1ff7c14f96805584071fcad30. Adaptación del v1.1 con comprobaciones estáticas, sin nueva suite local acreditada. Solo issue_comment created, cuerpo sintético ZERO-LAB-DEDUP-v12-A, emisor fijado, máximo dos runs elegibles, primer intento, timeout 2 min, GET y doble snapshot. Compara hash del cuerpo y autor entre comentarios visibles. No interpreta IDs SYNC reales.

| Caso | ID comentario | Run | Resultado observador | Coincidencias | Evento a inicio ms | Motor ms |
|---|---|---|---|---:|---:|---:|
| Original | 7567192586 | 48415359817 | OBSERVED | 1 | 9262 | 1944 |
| Repetición literal válida | 7567199848 | 48415421339 | DUPLICATE_CONFLICT | 2 | 9104 | 1847 |

Ambos runs completed/success y logs recuperados: authority NONE, dispatch false, gets 4, scope LAB_ONLY. La repetición es una ejecución real con resultado de conflicto, no un job omitido ni error de transporte. Ambos comentarios se conservan. Se distingue conflicto lógico de duplicado físico de webhook. No se demostró exactly-once, deduplicación durable, colisión de IDs semánticos, mismo ID con cuerpo modificado, borrado del original ni concurrencia. Una señal puede volver a parecer única tras borrado; una foto doble no constituye transacción. No usar este control para autorizar o despachar.

Retirada de main: 4fdd9204c18d2eea9f53749acce664f9d21b63c5; ausencia verificada true; original histórico preservado true. No más señales.

## Dictamen de viabilidad provisional
- Observador GitHub Actions: demostrado para señales sintéticas secuenciales, solo lectura. 5 señales originales válidas (v1.0, v1.1 A/B/C, v1.2 original), tiempos aproximados comentario a resultado 11.773, 9.510, 11.866, 9.313 y 11.206 s (suma de métricas log, precisión del timestamp de comentario 1 s); media 10.734 s. Dos señales no admitidas del lote omitidas, una repetición actual detectada como conflicto. No pérdida observada en esa muestra pequeña. No garantía de latencia.
- La ruta GitHub -> motor Python sin Work ni LLM ha sido demostrada. La ruta motor -> activación de agentes existentes NO ha sido demostrada.
- Catálogo de herramientas de esta sesión incluye Automations.run_now para una ejecución inmediata solicitada por el usuario y notify_parent para la relación padre configurada de un hilo. No constituyen una API externa acreditada para GitHub Actions ni habilitación transversal de cuentas. No se invocaron. No almacenar credenciales de ChatGPT, simular sesiones, cambiar horarios o crear puente sin autorización. No hay ahorro de cuota medido.
- Prioridad: diseño de puente oficial con capacidades verificadas, o alternativa observador + lectura por agentes en sus ciclos existentes, manteniendo claro que esta última no adelanta el despertar. No sustituir SYNC ni plan maestro. Pruebas de edición/borrado y concurrencia solo si aportan evidencia a una arquitectura de observación útil. Z04/Z05 parciales; Z06 auditoría independiente pendiente; Z07 bloqueada.
- No se tocaron SEQTIK, agentes, automatizaciones productivas ni horarios. Sin Work en motor. Sin nuevo ZIP ni copia privada certificada.
