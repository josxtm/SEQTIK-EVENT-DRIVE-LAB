# EVENT DRIVE ZERO — Z04 preflight

Estado: PREPARED / NO_GO. Documento inerte, no es un workflow ni autorización de ejecución.

| Parámetro | Valor |
|---|---|
| Repositorio aislado | josxtm/SEQTIK-EVENT-DRIVE-LAB |
| ID repositorio | 1490474731 |
| Rama por defecto | main |
| Issue de prueba | #1 |
| ID issue | 6906338941 |
| Emisor inicial propuesto | josxtm (ID 5718144) |
| Activación | NO |
| Producción | NO_GO |

Original de referencia: EVENT-DRIVE-ZERO-v0.8-Z04-DRAFT.zip, 11315 bytes, SHA-256 d64ac8b42902a17e0cff861bfdb645c1d986d4ff9815a725b8ec01b0036002bb. No se publica el ZIP aquí.

## Puertas antes de activar piloto
1. Aprobación específica de Jose para piloto aislado, distinta de autorización de producción.
2. Revisar candidato nuevo con filtros de repositorio, rama, issue y emisor por identificadores numéricos; validar que evento de PR no entra. Manual primero. Limitar ejecuciones y ventana.
3. Permisos mínimos issues:read, sin escrituras, PAT, secretos adicionales, IA ni checkout de código ajeno. No ejecutar texto de comentarios.
4. Verificar Actions y control de parada real. Ejecutar prueba manual y una señal sintética, después decidir lote pequeño 3+2.
5. Registrar resultado, latencia, errores y consumo GitHub si observable. Detener y deshabilitar tras ensayo.
6. No activar agentes ni modificar SEQTIK, horarios o SYNC #5. Ninguna fase se autoriza desde ZERO.

La escritura de esta documentación y la creación de la issue #1 solo acreditan preparación. No prueban permiso para instalar workflows ni ejecución en Actions.
