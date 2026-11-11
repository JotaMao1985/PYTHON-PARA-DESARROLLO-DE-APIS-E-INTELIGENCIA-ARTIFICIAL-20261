# Fuentes del material

| archivo | qué es | quién lo escribe |
|---|---|---|
| `referencias.json` | Las obras que el material puede citar, en CSL-JSON. | `scripts/fuentes/exportar_zotero.py`, desde la colección de Zotero «Docencia › 28549 Python para APIs e IA». Nunca a mano. |
| `apa-es.csl` | APA 7 con «y» en lugar de «&». Copia exacta del de Lógica de Programación Financiera; su cabecera lo explica. | Se copia de LPF. Cambiarlo cambia la huella de todas las islas. |
| `afirmaciones/NN.yaml` | Registro público de cada pasaje citado del capítulo NN: quién lo leyó, cuándo y el sha256 del extracto (no el extracto). | `scripts/fuentes/registrar_afirmaciones.py`, desde `Vault/Afirmaciones/`. Nunca a mano. |

**Estado al 2026-11-11:** `referencias.json` es la exportación real de la colección
(70 entradas). El capítulo 1 cita dos: `pep0634` y `python-doc-whatsnew311`. Diez entradas
de software no traen fecha de consulta: es un aviso mientras nadie las cite y una falla en
cuanto alguien lo haga (regla 29); se completan en Zotero y se vuelve a exportar.

La política de fuentes es la de LPF (`Usta 2026II/Logica de programacion/Material html/_fuentes/POLITICA_DE_FUENTES.md`):
cinco clases de afirmación, solo se cita lo leído, cada cita con localizador, y la cita
respalda solo lo que va antes de ella en su oración. El circuito y los guiones están en
`scripts/fuentes/README.md`.
