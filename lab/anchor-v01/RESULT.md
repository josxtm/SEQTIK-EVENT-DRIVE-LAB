# ZERO ANCHOR v0.1 — External reference feasibility
Estado: LAB_ONLY / REAL_GITHUB_CAS_PASS / LOCAL_ROLLBACK_DETECTED_WITH_CURRENT_REMOTE / NO_GO_PRODUCTION.

## Fuentes y alcance
Se recuperó RESULT.md de persistence-v01 y se comprobaron SHA256 locales exactos de zero_store.py (8e158fbc5531178a9e350e0032457acc1823a32d75507b409822acbb371905b5), test_zero_store.py (a7c7607516e959befcd53ea97ebcb7e0eb586825ac20c04c2cf4f650c1634dcd) y engine-output.synthetic.json (1a44a711bb91e6cd8c08430ce397c354418ff3e454a7cf41c916795108165d9e). Se creó una nueva SQLite local sintética, instance 167353ef2d6b49b3928e4c2dd1a1f099, con backups de revisiones 0 y 1 y base actual 2. La segunda revisión solo cambia un campo descriptivo sintético. Se precomputaron las revisiones antes de publicar en GitHub: no es un protocolo distribuido automatizado.

## Prueba remota real
Ruta exclusiva lab/anchor-v01/anchor.synthetic.json en main del repositorio de laboratorio. No se modificaron permisos ni protección de rama.
| rev | commit | blob | head SHA256 |
|---|---|---|---|
| 0 | 592521a48d2796ecd5de92aac17865f705087f78 | 51723b2017949215fb13b85ff1cd7f460b4111f2 | aeb204a8477583efa53e9f9206e40e0b33cfdbf12413a41cfeca2c6b5b5d96d5 |
| 1 | 073d0a587fcf0137f8ed127f3d6628b9dba12f74 | 663a06278f20fc02e04ab6a96ab0e1c8b655313d | 8a22f2e6f37a395cec6eab448c0c0aa9ae25589a0e07f1e4fae3af89e1fc4f27 |
| 2 | 87357e71cfc172e1ee42175ad879ad36daae9c9e | 9734cadc5901f2433c103f303517d58217c55ceb | f7898868012bcdcb3c04d3ac6269e47d6089ec577d45fcaacebc491e85230a4c |
Las tres lecturas posteriores a escritura coincidieron exactamente. Intento secuencial de publicar rev2 usando blob obsoleto rev0: HTTP409 CONFLICT, mensaje "lab/anchor-v01/anchor.synthetic.json does not match 51723b2017949215fb13b85ff1cd7f460b4111f2"; nueva lectura confirmó rev1 intacta. Publicación de rev2 con blob vigente rev1: éxito. Compare genesis→rev2: ahead=2, behind=0, merge_base=genesis. El CAS probado es sobre contenido de un archivo, no exclusión distribuida general.

## Prueba local con referencia remota
La referencia rev2 se transfirió manualmente desde la respuesta del conector de GitHub al proceso Python local. Coincidió con la referencia calculada previamente por SQLite.
- CURRENT_DB_REMOTE_REV2: PASS, contenido exacto de rev2 recuperado, dispatch false.
- genesis.db + rev2: ANCHOR_MISMATCH.
- rev1.db + rev2: ANCHOR_MISMATCH.
- CURRENT_DB + old rev1 anchor: ANCHOR_MISMATCH.
- OLD_DB + OLD_ANCHOR: ACCEPTED, limitación reproducida, no superada.
No se afirma que la referencia sea independiente de administradores de GitHub ni inmune a force push, borrado, restauración conjunta o una escritura con credenciales válidas. Un hash no autentica por sí mismo el origen.

## Decisión provisional
GitHub es viable como segunda referencia remota para detectar rollback local si su estado actual es fiable. No requiere nuevo proveedor. No es una fuente monotónica invulnerable. La próxima revisión debe fijar una referencia de confianza fuera del dominio de restauración, validar progresión de fuentes y tratar explícitamente escrituras interrumpidas entre SQLite y GitHub. No reintentar ni adoptar automáticamente un head incierto. Preferir un procedimiento acotado: leer y comprobar head remoto, reconciliar estado, proponer avance, confirmar CAS y releer; ante cualquier discrepancia congelar. En caso de fallo tras commit local, recuperar únicamente con evidencia completa de la intención y del journal, no por igualdad aparente de un hash. No implementar un dispatcher.

La prueba es una intervención manual del conector y Python, no ejecución autónoma end-to-end ni prueba de un fallo de red real. Base SQLite y backups de ensayo locales, sin copia privada certificada ni ZIP nuevo. Sin workflows, secretos, permisos, agentes, automatizaciones, cambios de horarios o escrituras en SEQTIK productivo. NO_GO producción.
