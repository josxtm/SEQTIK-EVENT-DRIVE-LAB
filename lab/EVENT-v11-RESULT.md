# ZERO Z04 — Lote automático v1.1
Estado: BATCH_3_POSITIVE_PASS / 2_NEGATIVE_RUNS_SKIPPED / RETIRED. Producción NO_GO.
Workflow commit 3f23ce141a4f0aaf516bb253f2990b00772995e2, blob e11caa174ad329238ccc144d14a3f9bede565c56. Derivado del v1.0, 9 comprobaciones estáticas de transformación; no suite Python nueva acreditada. Límite run_number <=5 y primer intento, tres cuerpos permitidos, emisor y scope fijados, ventana y timeout de dos minutos, sin escrituras del motor. Señales publicadas secuencialmente desde conector GitHub.
| Señal | ID comentario | Run | Resultado | Evento→inicio ms | Motor ms |
|---|---|---|---|---:|---:|
| A | 7567003226 | 48413949347 | success | 8298 | 1212 |
| B | 7567011710 | 48414016983 | success | 10170 | 1696 |
| C | 7567021641 | 48414084455 | success | 8112 | 1201 |
| INVALID | 7567028129 | 48414130323 | skipped | — | — |
| Señal antigua v1.0 | 7567034643 | 48414179202 | skipped | — | — |
Logs A/B/C recuperados: state OBSERVED, authority NONE, dispatch false, gets 4; counts 2/3/4; hashes 87278a92a85229e39a5ae021fb4c1cf2c18d3c1061d58db30c7cbbdfd3baa859, 6e515e0233733d6c27a51e9d40952f2f13d1734690ce01b4e8ab596ba96a1cc2, 20b59eb2f015c0bd0d6ab3e28b86f2d0be846133b9ce525a10e75bb1ee24731e. Run 4 job skipped sin pasos. Run 5 completed/skipped y consulta de jobs devolvió []: no evidencia adicional de job. 3/3 señales positivas y 2/2 runs negativos omitidos; no pérdida observada en esta muestra. No prueba deduplicación de señal válida repetida dentro del límite, ni otro emisor, edición, borrado o concurrencia. Run_number limita jobs elegibles, no cantidad de runs registrados. Media aproximada evento→resultado calculada sumando tiempos: 10.230 s, rango 9.313–11.866 s; mediana 9.510 s. 4 GET por señal, 12 totales en motor para lote. Cuatro positivas históricas incluyendo v1.0: media 10.616 s aprox. Resolución de timestamps de comentario 1 segundo; no extrapolar. No se verificó facturación ni ahorro de cuota ni activación de agentes.
Retirada 1ce8bbfb2122a387b5465499fe60566456a865b7; ausencia verificada true; original histórico preservado true. No más señales. Siguiente: cerrar límites de repetición y preparar dictamen de viabilidad observador vs activación efectiva de agentes. No producción, Work, cambios de horarios ni encargos a agentes.
