# ZERO ECO — cierre de evaluación
Estado: LAB_REPLAY_COMPLETE / SELECTOR_NOT_APPROVED / BRIDGE_DEPENDENCY / PRODUCTION_NO_GO.

Gemini reconoció no disponer de eco-evidence-replay.js ni ECO-REPLAY.json; su informe es una revisión de arquitectura, no auditoría independiente del código. Se recuperaron los originales fijados: selector commit 60296f26c6511aa866a39ac8085736d7a6a2b706 blob 53f61bbf085d9b05a2c3075a313fcb2fcbc05fc6; métricas commit 497d4c97d656efadd7365df138951f2668693b82 blob ca7a77d2e2e46f7910e8ed491d0a47041cb7516c; dictamen ECO-VIABILITY.md commit f91f9048499583153796b6a3787577327daf4d9a. Pins contrastados mediante conector.

Controles ejecutados contra selectEvidence original usando datos sintéticos:
1. Referencia anterior válida: 2 registros seleccionados, 0 unresolved.
2. Ciclo con referencia hacia delante: 2 registros, 1 unresolved, recorrido termina.
3. REF mixto 'SQ-A; see pending attachment outside this issue': 2 registros, 0 unresolved; texto libre no clasificado.
4. Edición de mensaje de ID anterior al cursor: 0 raíces, 0 seleccionados; no detectada por selector.
5. ID lógico duplicado fuera del conjunto alcanzable: 0 raíces, 0 malformed; no contabilizado.
6. REF '#12': externalCount 1; contenido externo no recuperado.
7. Delta vacío: requiresFullReview true.
8. ID físico duplicado: excepción DUPLICATE_PHYSICAL.
Los siete retornos normales mantienen authority NONE, dispatch false y requiresFullReview true. Las limitaciones reproducidas no se consideran defensas superadas. Este es un selector auxiliar lexical, no un reconciliador de snapshots ni una autoridad.

Recalculadas sumas de cinco cortes activos: 738246 bytes completos, 227342 delta (69.2051% menos), 626108 cierre (15.1898% menos). Coinciden con aggregateActiveCases. 12/24 y 24/24 referencias de control, selección retrospectiva no ciega. 41817 bytes fijos incluyen plan maestro y cuerpo de incidencia, no solo el plan. Ninguna ejecución de modelo evitada medida; ahorro de cuota y llamadas no acreditado.

Decisión: conservar RC1 y resultados, no integrar ECO en agentes actuales, no añadir correcciones a un selector no aprobado para producción. Revisitar solo si existe un caso de uso de preflight externo soportado con evidencia de ahorro y cobertura. Prioridad de investigación pendiente: ZERO BRIDGE para agentes existentes o alternativa separada expresamente autorizada. No se ha modificado SEQTIK, permisos, horarios, workflows, automatizaciones, agentes ni copias privadas. No se creó ZIP. No se autoriza producción.
