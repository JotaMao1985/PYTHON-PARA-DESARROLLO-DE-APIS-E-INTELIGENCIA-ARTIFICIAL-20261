# Fuentes y citas del material

La cadena de citas de Lógica de Programación Financiera (LPF), traída a este curso el
2026-11-11 (fase F3 del plan de gestión documental). **Son copias adaptadas, no una
librería compartida**: cada guion dice arriba de dónde viene y qué cambia. Lo que no se
copia es LP-CORE: `Cita`, `Referencias`, `Fuente` e `Ilustrativo` llegan con
`lp-base.html` al montar el capítulo, igual que el resto de la librería.

```text
Zotero «Docencia › 28549 Python para APIs e IA»
   │  exportar_zotero.py                  (API local de Zotero, solo lectura)
   ▼
_fuentes/referencias.json                 (CSL-JSON, lista blanca de campos)
   │
heredado/N_….html  ── <Cita k="clave" loc="…"/> escrito en el courseData
   │  convertir_datos.py → montar.py      (scripts/migracion/)
   ▼
N_….html           ── el capítulo, con sus <Cita/> y un <Referencias /> en la última lección
   │  estampar_referencias.py             (pandoc + _fuentes/apa-es.csl, es-CO)
   ▼
isla LP-REFS       ── JSON con las entradas en APA 7, entre </script> y </body>
   │
Vault/Afirmaciones/*.md  (privado)  ── registrar_afirmaciones.py ──▶ _fuentes/afirmaciones/NN.yaml
   │
verificar_fuentes.py  ── reglas 26–32
```

## Cómo se usa

Citar algo en un capítulo:

1. La obra tiene que estar en la colección de Zotero, con su «Clave de cita»
   (`^[a-z][a-z0-9_-]*$`). Luego:

   ```bash
   python3 scripts/fuentes/exportar_zotero.py
   ```

2. Se escribe la cita **en `heredado/`**, que es donde viven los retoques de contenido y
   lo único que sobrevive a un remontaje. Dentro de una cadena del `courseData`, con
   comillas simples para no escapar nada: `<Cita k='clave' loc='sección X'/>`. La cita
   respalda lo que va antes de ella en su oración, y nada más.
   - En el pie de una gráfica (`chartData.description`) también vale: `convertir_datos.py`
     pasa entonces el pie como JSX y su texto llano a `descripcion`.
   - La lista sale de `referencias: true` en el `content` de la **última** lección:
     `convertir_datos.py` pone ahí `<Referencias />`, antes de «Para seguir leyendo».

3. Se remonta y se estampa:

   ```bash
   N=1; F=heredado/$(ls heredado | grep "^${N}_Python")
   python3 scripts/migracion/convertir_datos.py "$F" --salida build/migracion/m$N
   python3 scripts/migracion/estilos.py         "$F" --piezas build/migracion/m$N
   python3 scripts/migracion/montar.py          scripts/migracion/recetas/modulo_$N.json
   python3 scripts/fuentes/estampar_referencias.py $N
   ```

   `montar.py` conserva la isla que el capítulo ya tenía (así remontar sin cambios no
   cambia el archivo) y quita la de la demo de LPF que trae `lp-base.html`. Si las citas
   cambiaron, la isla conservada queda vieja: lo dice la regla 28 y se arregla
   estampando.

4. Cada pasaje citado necesita su nota en `Vault/Afirmaciones/` (`clase: citada`,
   `estado: verificada`, con el extracto) y su fila pública:

   ```bash
   python3 scripts/fuentes/registrar_afirmaciones.py $N
   python3 scripts/fuentes/verificar_fuentes.py $N
   ```

Desde un worktree, `montar.py` encuentra `lp-base.html` en la carpeta principal del
repositorio; para usar otra plantilla, `LP_BASE=/ruta/a/lp-base.html`.

## Las reglas

| | qué comprueba | falla o avisa |
|---|---|---|
| 26 | Toda clave citada es literal, está en `referencias.json` y en la isla. | falla |
| 27 | La isla trae lo citado y nada más; hay un único `<Referencias />`, en la última lección. | falla |
| 28 | La isla es la que el estampador escribiría hoy: la `huella` (fuentes, estilo, conjunto de citas) y el `sello` (nadie la editó). Con `--con-pandoc`, además, se vuelve a formatear. | falla |
| 29 | Cada entrada de `referencias.json` tiene autor, título, DOI/ISBN/URL y, si solo tiene URL, fecha de consulta; ninguna trae campos privados; están ordenadas y sin repetir. | falla si se cita (o si es de forma); avisa si nadie la cita |
| 30 | Figura (gráfica, tabla, `svg`, `figure`) sin fuente. | avisa |
| 31 | Cada par (clave, `loc`) citado tiene una fila leída en `afirmaciones/NN.yaml`, y el ancla de cada fila sigue en el capítulo. | falla |
| 32 | Entidad o norma (PEP, RFC, ISO, OpenAPI, OWASP, PSF, IETF, W3C, las financieras de LPF…) nombrada sin cita en su párrafo. | avisa |

Las 30 y 32 viven en `comprobar_fuentes.js` y necesitan Node con `@babel/core` y
`@babel/preset-react` globales. Lo revisado se calla con un comentario `fuente-ok: motivo`
en la línea o en la anterior.

```bash
python3 scripts/fuentes/pruebas_fuentes.py     # 24 pruebas: base limpia y negativas por regla
```

## Qué cambia respecto de LPF

- **Rutas.** Los guiones están en `scripts/fuentes/`; el material es la raíz del repo y las
  fuentes, `_fuentes/`. Los capítulos son `N_Python_para_APIS*.html` (1 a 13, sin cero
  delante), y se pueden pedir por número.
- **Sin `--demo`.** En LPF estampaba la isla de su plantilla; este curso no tiene
  plantilla propia, y `montar.py` quita esa isla al montar.
- **Verificador aparte.** `verificar_fuentes.py` lleva solo las reglas de fuentes, con sus
  números de LPF; el resto de aquel `verificar.py` (cuota E1–E8, CodeTabs en cuatro
  lenguajes…) es de LPF.
- **Colección por omisión** «28549 Python para APIs e IA», con aviso si no cuelga de
  «Docencia».
- **Léxico de la regla 32** ampliado con normas técnicas (PEP, RFC, ECMA, OpenAPI, OWASP,
  GDPR) y quien las expide (PSF, IETF, W3C).
- **`convertir_datos.py`** acepta `<Cita/>` en el pie de una gráfica y `referencias: true`
  en una lección. LPF escribe el JSX a mano y no lo necesita.
- **`montar.py`** conserva la isla del capítulo y quita la de la demo.
- `apa-es.csl` es una copia exacta del de LPF.

## Pendiente

- `_fuentes/referencias.json` es **de prueba** (las dos obras del piloto, con metadatos
  copiados de sus páginas oficiales). Se sustituye con la primera exportación real; las
  claves `psf2026whatsnew311` y `bucher2020pep634` tienen que existir en Zotero con esa
  «Clave de cita», o cambiarse en `heredado/1_Python_para_APIS_IA.html`.
