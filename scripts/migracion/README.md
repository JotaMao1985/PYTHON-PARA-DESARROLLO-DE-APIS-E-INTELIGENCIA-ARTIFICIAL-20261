# Migración del material a LP-CORE

Convierte un módulo heredado en un capítulo de LP-CORE, la librería de
componentes que este curso comparte con Lógica de Programación Financiera.

**El capítulo montado sustituye al heredado y conserva su nombre.** El heredado
pasa a `heredado/`, con el mismo nombre, y a partir de ahí sólo lo leen estos
guiones.

```text
1_Python_para_APIS_IA.html            ← el capítulo LP-CORE: es lo que se publica
heredado/1_Python_para_APIS_IA.html   ← la fuente: sólo la leen los guiones
```

Así el capítulo montado **sí se versiona**, que es la única forma de que llegue
a los estudiantes: `.github/workflows/static.yml` publica el repositorio tal cual
desde `main`, e `index.html` y el syllabus enlazan por nombre. Al conservarlo, no
hubo que tocar ni un enlace.

El heredado se guarda —en vez de sobrescribirlo y confiar en el historial de
git— porque **LP-CORE está vivo**: vive en el repositorio de Lógica de
Programación Financiera, que sigue en desarrollo, y cada cambio de la librería
obliga a volver a montar estos capítulos. Sin la fuente a mano habría que
editarlos a mano, que es justo lo que la cadena evita.

Lo intermedio (`build/`) no se versiona: no lo lee nadie y se rehace en un
segundo.

Hay **cinco bocas de entrada**, porque el material heredado no es homogéneo, y
una sola cadena de salida. Lo que cambia es de dónde se saca el contenido; el
contrato de piezas —`jsx/<id>.jsx` y `graficas.jsx`— y el montaje son los
mismos.

## Familias de módulos

| Familia | Módulos | Cómo se migra |
|---|---|---|
| `<section id>` + Plotly | 10, 11, 12 | `graficas.py` + `convertir.py` |
| `courseData` + Chart.js | 1, 2 | `convertir_datos.py` |
| Un `<article id>` por `<h2>`, con diagramas SVG | 5, 7, 8, 9 | `convertir_plano.py` |
| **React con `const curriculum = [...]` de datos** | **3, 4**, 6 | **`convertir_react.py`** |
| React con secciones ya en componentes | 13 | `deduplicar.py` |

> Esta tabla se ha equivocado dos veces, y las dos de la misma manera: dando por
> «HTML plano» un módulo que no lo era.
>
> Hasta agosto de 2026 decía que los módulos 1 y 2 eran «HTML plano, pequeños» a
> los que sólo les faltaba trocear por `<h2>`. Era falso: son aplicaciones de una
> sola página con todo el contenido en un objeto `courseData`, y sus gráficas son
> de Chart.js, no de Plotly.
>
> Y decía que el 5, el 7, el 8 y el 9 eran «HTML plano, **sin secciones**». Lo
> segundo también era falso, y en la dirección contraria: sí traen secciones
> —un `<article id="modulo-N">` por cada `<h2>` del temario, que la navegación
> propia enseña y esconde con `style.display`—, así que el troceo sale casi
> gratis. El trabajo estaba donde la tabla no miraba: en los 231 diagramas SVG.
>
> Y la última fila decía «ReactDOM con navegación propia: 3, 4, 6, 13», como si
> fueran una. No lo son: el 3, el 4 y el 6 guardan el contenido en un
> `const curriculum = [...]` **de datos**, y el 13 ya lo tiene repartido en
> componentes de sección. Al 13 no hay que convertirlo, hay que deduplicarlo:
> trae su propio `Box`, su `Pipeline`, su `usePlotly` y su `ChartFrame`, que es
> justo lo que LP-CORE ya pone.
>
> La lección, las tres veces, es la misma: **contar el material antes de escribir
> la herramienta.** Cuesta un `grep` y ahorra un guion entero.

## Cómo se migra un módulo

**Familia `<section id>`** (10, 11, 12):

```bash
N=11; F=heredado/$(ls heredado | grep "^${N}_Python")

python3 scripts/migracion/graficas.py  "$F" --salida build/migracion/m$N
python3 scripts/migracion/convertir.py "$F" --todas \
        --salida build/migracion/m$N/jsx --graficas build/migracion/m$N/graficas.json
python3 scripts/migracion/estilos.py   "$F" --piezas build/migracion/m$N
python3 scripts/migracion/montar.py    scripts/migracion/recetas/modulo_$N.json
```

**Familia `courseData`** (1 y 2). Un guion menos: las gráficas salen del mismo
objeto que el texto, así que no hay paso aparte.

```bash
N=1; F=heredado/$(ls heredado | grep "^${N}_Python")

python3 scripts/migracion/convertir_datos.py "$F" --salida build/migracion/m$N
python3 scripts/migracion/estilos.py         "$F" --piezas build/migracion/m$N
python3 scripts/migracion/montar.py          scripts/migracion/recetas/modulo_$N.json
python3 scripts/migracion/auditar.py $N
```

**Familia `<article id>`** (5, 7, 8 y 9). Tampoco hay paso de gráficas: estos
módulos no traen ninguna. Los diagramas son SVG escritos a mano y viajan dentro
del JSX.

```bash
N=7; F=heredado/$(ls heredado | grep "^${N}_Python")

PYTHONPATH=scripts/migracion \
python3 scripts/migracion/convertir_plano.py "$F" --salida build/migracion/m$N
python3 scripts/migracion/estilos.py         "$F" --piezas build/migracion/m$N
python3 scripts/migracion/montar.py          scripts/migracion/recetas/modulo_$N.json
```

`PYTHONPATH` hace falta porque el guion importa de `convertir.py` y de
`convertir_datos.py`, que están a su lado. Escribe además `titulos.json` con el
`<h2>` de cada artículo: es lo que hay que copiar —y numerar— en la receta.

**Familia `curriculum`** (3, 4 y 6). La misma forma, con `convertir_react.py`:

```bash
N=3; F=heredado/$(ls heredado | grep "^${N}_Python")

PYTHONPATH=scripts/migracion \
python3 scripts/migracion/convertir_react.py "$F" --salida build/migracion/m$N
python3 scripts/migracion/estilos.py         "$F" --piezas build/migracion/m$N
python3 scripts/migracion/montar.py          scripts/migracion/recetas/modulo_$N.json
```

**Familia de los componentes** (13). La misma forma otra vez, con
`deduplicar.py`, que no necesita `PYTHONPATH` porque no importa de al lado:

```bash
N=13; F=heredado/$(ls heredado | grep "^${N}_Python")

python3 scripts/migracion/deduplicar.py "$F" --salida build/migracion/m$N
python3 scripts/migracion/estilos.py    "$F" --piezas build/migracion/m$N
python3 scripts/migracion/montar.py     scripts/migracion/recetas/modulo_$N.json
```

El orden importa: `estilos.py` mira el JSX ya convertido para saber qué clases
siguen vivas, y `montar.py` necesita las piezas.

| Guion | Qué hace |
|---|---|
| `graficas.py` | `Plotly.newPlot` de `plotly.io.to_html` → `usePlotly` + `ChartFrame`. Descarta el `template` por defecto y la altura, que la fija la clase del marco. |
| `convertir.py` | Una `<section>` → un componente de sección. `div.box` → `Box`, `<pre>` con resaltado a mano → `CodeBlock`, `box solution` → `Accordion`. El `<pre>` puede declarar `data-titulo="app/modelo.json"` y `data-lang="json"`, que mandan sobre lo que el guion deduce del código: hacen falta cuando el bloque no admite un comentario con su nombre (un JSON con la línea `# archivo` en cabecera se copiaba roto) o cuando la heurística de `lang` no acierta (un `docker build … <<'EOF'` con un `FROM` dentro salía como `dockerfile`). |
| `convertir_datos.py` | El objeto `courseData` → secciones y gráficas. Ver abajo. |
| `convertir_plano.py` | Un `<article id>` → un componente de sección. `.tip-box` → `Box`, `<details>` → `Accordion`, los radios de «Verificación de Comprensión» → `Quiz`, y los atributos de los SVG a camelCase. Ver abajo. |
| `convertir_react.py` | Una entrada del `curriculum` heredado → un componente de sección. El `content` se copia literal, porque ya es JSX; sólo `.tip-box` → `Box`. Ver abajo. |
| `deduplicar.py` | Un componente de sección del heredado → un componente de sección de LP-CORE, quitándole lo que la plantilla ya pone. Saca los `usePlotly` a `graficas.jsx` y pega las constantes de código en su `CodeBlock`. Ver abajo. |
| `estilos.py` | Rescata del `<style>` original sólo las reglas de los diagramas propios que LP-CORE no cubre, con las variables resueltas. Mira las secciones **y** `graficas.jsx`, y cuenta como clase el `height` de un `ChartFrame`: es lo que el componente pone en el `div` de la gráfica, y sin su regla el marco mide cero sin que Plotly se queje. |
| `montar.py` | Arma el archivo sobre `lp-base.html`: `<head>`, `CONFIG`, CSS, gráficas, secciones y `curriculum`. Poda lo que quede de la demo de LPF. |
| `parche_cabecera_codigo.py` | Hace que la cabecera de `CodeBlock` se parta a 375 px (`flex-wrap` en `.lp-code-header`; `min-width: 0` y `overflow-wrap: anywhere` en `.lp-code-title`), que LP-CORE dejaba rígida y con los botones fuera de la pantalla. `montar.py` lo aplica a la plantilla; sin argumentos, el guion lo aplica en el sitio a los capítulos y talleres ya montados, sin remontarlos. Idempotente. |
| `auditar.py` | Comprueba que no se perdió contenido: cada palabra del origen, con su frecuencia, tiene que estar en el JSX. |

## La familia `courseData`

Los módulos 1 y 2 no son HTML estático: son una aplicación de una sola página.
El contenido vive en un objeto JavaScript con un `modules[]` y el armazón lo
pinta con plantillas literales. En el HTML no hay ni una `<section id>` de
contenido ni una caja `div.box`.

Sale **más barato**, no más caro: el contenido ya está estructurado, así que no
hay que analizar HTML. Cada `module` es una sección y las formas encajan casi
una a una:

| `courseData` | LP-CORE |
|---|---|
| `concept.text` | prosa; `<br><br>` pasa a corte de párrafo, el simple se queda (hace listas) |
| `concept.analogy` · `concept.warning` | `Box`, con el tipo que dice el emoji |
| `code` | `CodeBlock`, y `output` plegado en un `Accordion` «Ver salida» |
| `codeExplanation` | `Accordion`, un pliegue por paso |
| `quiz` · `quizzes[]` | `Quiz` |
| `comparison[]` | tabla — viene en dos formas, `{tool,use,detail}` y `{title,pros,cons,bestFor}` |
| `glossary` | `Accordion` con la tabla de términos |
| `bonus` | `Accordion`: es material de consulta fuera de sesión |
| `resources[]` | la lista de lecturas del cierre |
| `chartData` | `usePlotly` + `ChartFrame`; `bar` es `bar` y `radar` es `scatterpolar` cerrado sobre sí mismo |

Además hay contenido **fuera** de `courseData`: la apertura y el reparto del
tiempo son HTML estático marcado con `data-fase3`, delante del armazón. Salen
como una sección `portada`, con la apertura en un `Motivacion`. El módulo 2 no
trae apertura; sólo reparto.

### Por qué Node

`courseData` no es JSON y no hay forma honrada de fingir que lo es: trae
plantillas literales de varias líneas, comas finales y claves sin comillas. Lo
evalúa Node, que es quien conoce las reglas.

Contar llaves para encontrar dónde acaba el objeto **no funciona**: dentro hay
fragmentos de Python en plantillas literales, y esos traen llaves de diccionario
en la columna cero. En el módulo 2, el primer cierre plausible aparece 43 000
caracteres antes del verdadero. Así que se proponen los cierres candidatos y se
acepta el primero que Node consiga parsear como objeto con `modules`.

## La familia `<article id>`

El troceo es lo barato: cada `<h2>` del temario vive dentro de su
`<article id="modulo-N">`, así que la sección ya viene delimitada y el `<h2>`
da el título. Lo que hay que quitar de cada artículo es lo que LP-CORE ya
dibuja: la banda de título con su icono, y el «Anterior · 1 de 8 · Siguiente»
del pie, cuyos `href="#modulo-1"` además ya no llevan a ninguna parte.

Lo caro son los **231 diagramas**, con 1 822 atributos con guion. En una página
normal esto no se nota porque el analizador de HTML corrige los nombres al
entrar en contenido SVG; JSX no analiza HTML, así que ahí `stroke-width` es una
propiedad desconocida y el trazo no se dibuja. Lo mismo con `viewBox`, que el
módulo 7 escribe 27 veces en minúscula: en SVG el nombre distingue mayúsculas y
sin él el dibujo no escala. Se cambia **sólo el nombre del atributo, y sólo
dentro de un `<svg>`**: fuera, el guion es correcto —`data-language` se escribe
igual en JSX— y hay prosa que habla de `font-size` sin que eso sea un atributo.

Cuatro cosas de este material que costaron su rato:

- **Los cuestionarios hay que convertirlos, no copiarlos.** Los radios del
  heredado sólo funcionan con su guion de barajado, que es el que quita la
  clase `font-medium` de la opción correcta al cargar la página. Ese guion no
  se lleva —LP-CORE no tiene dónde ponerlo—, así que copiar el marcado tal cual
  dejaría **la respuesta correcta en negrita desde el principio**. Van a `Quiz`,
  que califica pero **no baraja**: las opciones salen en el orden del heredado.
  Esto se dio por hecho al migrar y no lo era; sin el barajado, las 18
  preguntas del módulo 7 se aprobaban marcando siempre la opción más larga. Por
  eso el guion avisa cuando un cuestionario tiene la clave siempre en la misma
  letra o siempre en la opción más larga. La insignia («Nivel Medio», o
  «Sección 4 · aplicar» desde la revisión del módulo 7) entra en el enunciado,
  porque `Quiz` no tiene campo para ella y es lo único que sitúa la pregunta.
- **Un `<pre>` con un `<svg>` dentro es un diagrama, no código.** El módulo 7
  mete tres diagramas grandes en la tarjeta oscura de los bloques de código,
  para reutilizar el estilo. Tratarlos como código los aplana: `texto_plano` se
  queda con los rótulos y tira el dibujo. Eran los tres avisos de «lang sin
  determinar» que soltaba el guion, y por eso ese aviso existe.
- **Las fórmulas cambian de delimitador.** El heredado carga KaTeX y escribe
  `$x$`; LP-CORE compone con MathJax, cuya configuración sólo reconoce `\(x\)`
  en línea. En bloque no hay problema: `$$…$$` lo entienden los dos. Sin
  traducir, las fórmulas no fallan —salen como texto con dólares, que es
  peor—. La pareja no puede cruzar una etiqueta ni pasar de 200 caracteres:
  es lo que impide que el `$` suelto de un precio (`"$1,500.00"`) se enganche
  con el siguiente de verdad y se trague el párrafo de en medio.
- **El `<` que no abre etiqueta.** Uno solo en los cuatro módulos, dentro de
  una fórmula (`$p < 0.05$`), y bastaba para que Babel no compilara la página
  entera. Se escapa cuando le sigue un espacio o una cifra, que es cuando no
  hay ambigüedad posible. Pegado a una letra no se toca: el analizador de HTML
  también lo leería como etiqueta, así que traducirlo sería cambiar el
  significado en vez de conservarlo.

## La familia `curriculum`

Es la más barata de las tres, y por un motivo que conviene decir claro: **el
JSX ya está escrito.** Los módulos 3, 4 y 6 son aplicaciones de React con Babel
en el navegador —el mismo montaje que LP-CORE— y su contenido vive en un
`const curriculum = [...]` cuya forma es casi la que LP-CORE espera:

```js
{ id, title, codeTitle, icon, content: (<div>…</div>), pythonCode: `…` }
```

De ahí sale una sección: el `content` **tal cual** más un `CodeBlock` con
`codeTitle` y `pythonCode`. Lo único que se traduce es `div.tip-box` → `Box`.

El `content` no pasa por `escapar_jsx` ni por `limpiar_jsx`, y eso es lo
importante: es JSX escrito a mano, con sus expresiones y sus comentarios
`{/* … */}`. Escaparle las llaves —que es lo correcto con el HTML de las otras
dos familias— lo rompería.

Para leer el `curriculum` se usa la **indentación**, no un analizador de
JavaScript: el `)` que cierra un `content` está siempre a dieciséis espacios.
Contar paréntesis obligaría a saber si el que se mira va dentro de una cadena,
y la prosa lleva comillas simples en castellano y en los ejemplos de código.

### El cuestionario, y el icono que tira la página

Dos cosas más que trae esta familia, y que salieron con el módulo 4:

- **El cuestionario no vive donde se pinta**, y en cada módulo está en un
  sitio distinto. En el 4, fuera del `curriculum`: la entrada sólo se marca
  con `isQuiz: true` y las preguntas están en un array `quizQuestions` de al
  lado, con el rótulo en el App. En el 6, dentro de su propio componente
  —`InteractiveQuiz`, con su `const questions`—, al que el contenido llama con
  `<InteractiveQuiz />` y rotula con el `<h3>` de encima. Los dos salen por el
  mismo sitio: el `bloque_quiz` que usan los módulos 1 y 2, que sólo pide
  renombrar `explanation` a `feedback`, y con el que viene gratis el recorte
  de la felicitación. Las preguntas las lee Node y no `json.loads`: las del
  módulo 6 van en comillas simples y traen comillas dobles dentro, así que no
  son JSON ni entrecomillando las claves.

  Del módulo 6 sale además una insignia por pregunta con la lección de la que
  viene —«Lección 2 — Arquitectura»—, que es la misma marca que lleva la
  dificultad en la familia de los artículos y por el mismo motivo: `Quiz` no
  tiene campo para ella y perderla deja la pregunta sin situar. Un enunciado
  con insignia deja de ser una cadena y pasa a ser un fragmento de JSX, con el
  texto entre llaves —`{"…"}`— en vez de escapado.

  Y el `<h3>` que anunciaba el cuestionario **se va con él**: `Quiz` dibuja su
  propia cabecera con ese texto, así que dejarlo sería el mismo rótulo dos
  veces seguidas. Es lo mismo que pasa en la familia de los artículos con el
  «Ver Respuesta y Retroalimentación».
- **`<Icons.X />` dentro del contenido puede dejar la página en blanco.** El
  icono de una sección pasa por `renderIcon`, que devuelve `null` si no conoce
  el nombre: falla en silencio, y para eso está la comprobación de la receta.
  Pero escrito dentro del contenido no pasa por ahí: un nombre que `Icons` no
  define es `undefined` en posición de componente y React tira la página
  entera con un «Minified React error #130» que no dice de dónde viene. Pasó
  con `Icons.Structure`. Ahora `convertir_react.py` traduce los nombres que
  conoce y **`montar.py` se niega a montar** si queda alguno que la plantilla
  no define.

### Los componentes propios no los mueve el guion

Cada módulo de esta familia trae los suyos —el `AIClassBuilder` del 3, el
`ComparisonDiagram` y el `Tooltip` del 6—. **Se portan a mano**, a
`componentes/modulo_N.jsx`, y la receta los nombra; `montar.py` los estampa
entre sus centinelas. No es pereza: adaptar un componente a un sitio distinto
del que se escribió es un juicio, no una transformación. El del módulo 3 vivía
en un panel lateral de 384 px con `h-full` y su propio scroll; en LP-CORE la
sección es una columna, así que `h-full` lo dejaría de altura cero. Cambian el
marco, `Icons.Sparkles` —que LP-CORE no tiene, y `renderIcon` devuelve `null`
en silencio para un nombre que no conoce— y el `lang` del `CodeBlock`, que sin
declarar cae en `pseudo`. La lógica, ni una línea.

Los dos del módulo 6 son el caso contrario, y por eso se copian **literales**:
ya se dibujaban dentro de la columna de contenido, que es exactamente donde
LP-CORE los pone. Lo que hubo que comprobar antes de copiarlos es que la
plantilla les da lo que usan: `useState` está destructurado en el ámbito,
`.animate-fade-in` existe con la misma animación, `primary` y `secondary` son
los mismos colores en las dos configuraciones de Tailwind, y `.prose-lp` —que
sólo estiliza `p`, `h3`, `h4`, listas, `strong` y tablas— no los toca, así que
tampoco hace falta `not-prose`.

**El `InteractiveQuiz` del 6 es la excepción: no se porta.** Sus ocho
preguntas van al `Quiz` de LP-CORE, que hace lo mismo —califica, enseña la
justificación, da el porcentaje y deja reintentar—. Portarlo sería publicar un
segundo cuestionario al lado del que la plantilla ya trae, que es justo lo que
hay que deshacer en el módulo 13.

### El laboratorio que no se migró, porque no se veía

El módulo 3 trae un «Laboratorio de Datos» entero —entrada de datos, media,
mediana, varianza poblacional y muestral, polimorfismo en vivo— gobernado por
seis valores de `interactiveType`. **No se ve nunca.** El panel derecho está
detrás de `interactiveType === 'ai_builder'` y dentro vuelve a preguntar lo
mismo, así que la rama del laboratorio es inalcanzable; de los seis valores,
cinco no pintan nada. Se comprobó en el DOM de la página publicada, sección por
sección, antes de decidir.

En el módulo 6 el mismo campo tampoco pinta nada, y ahí se ve aún más claro:
sus ocho entradas dicen `interactiveType: 'concept'` y su App no tiene segundo
panel —el `<main>` es una sola columna con el contenido y el bloque de código—,
así que el campo no lo lee nadie. El guion lo avisa igual, porque el aviso no
sabe cuál de los dos casos tiene delante.

No se migra, porque migrarlo sería **publicar algo que nunca se publicó**: la
regla de esta cadena es conservar lo que el material hacía, no lo que su código
pretendía hacer. `convertir_react.py` lo dice en voz alta al terminar, para que
quien lea el heredado no crea que se quedó a medias. Si el laboratorio se
quiere de verdad, es una decisión pedagógica y va como componente propio, igual
que el `AIClassBuilder`.

## La familia de los componentes

El módulo 13 es el único, y con él la palabra «convertir» no vale: **no hay
nada que convertir, hay que quitar**. Su contenido no está en datos sino en
siete componentes de sección que el `curriculum` sólo nombra:

```js
{ id: 'ciclo', title: '2. Ciclo de vida del modelo', icon: 'Activity',
  component: CicloVidaSection }
```

Y trae su propio `Box`, su `Pipeline`, su `usePlotly` y su `ChartFrame`, que
son **los mismos** que los de LP-CORE —mismas props, mismos tipos, mismo
marcado—, así que las secciones siguen funcionando con los de la plantilla sin
tocar una línea. Se comprobó uno a uno antes de darlo por hecho: es la clase de
suposición que, si falla, falla en silencio.

Tres cosas sí cambian de sitio, y ninguna es cosmética:

- **Los `usePlotly` salen de la sección.** `montar.py` emite cada sección como
  una flecha de cuerpo-expresión —`const X = () => (<div …>…</div>)`— y ahí no
  cabe un hook. Cada uno se va con su `<ChartFrame>` a un componente de
  `graficas.jsx`, que es donde los módulos 10, 11 y 12 ya los tienen, y la
  sección se queda con `<GraficaXxx caption="…" />`. Los dos tienen que viajar
  juntos: el hook pinta sobre el `id` que el marco crea en el DOM.
- **Las constantes de código se pegan en su `CodeBlock`.** El heredado declara
  veintisiete al lado de la sección que las usa —cada una en un solo sitio— y
  fuera del componente no hay dónde ponerlas. Se copian literales dentro de
  `code={` … `}`, que es como las emiten las otras cuatro bocas. La forma que
  se sustituye es la llave y no el atributo, porque una de ellas —el árbol de
  directorios del mini-proyecto— no va en un `CodeBlock` sino suelta dentro de
  un `<div>` con `whitespace-pre`.
- **`chart-h-340` y `chart-h-380` no existen en LP-CORE.** No se traducen a la
  altura más cercana, que cambiaría el dibujo: son reglas del `<style>` y las
  rescata `estilos.py`. Esto obligó a arreglar el guion —ver su fila en la
  tabla—, porque miraba sólo las secciones y esas dos clases se habían ido con
  las gráficas.

El `QA` de la autoevaluación —quince preguntas con su respuesta a la vista— se
porta a mano, como todo componente propio: LP-CORE no tiene nada equivalente y
no se convierte en `Accordion` porque plegar la respuesta cambia el trato, y el
material ya dice cuándo conviene mirarla. El `Filename` no se porta: se declara
y no lo invoca nadie, igual que el laboratorio del módulo 3.

### El resaltador roto, que es lo que hace que esto sea un arreglo

El heredado trae además su propio `CodeBlock`, con cien líneas de resaltado
escrito a mano, y **está roto en la página publicada**. Su mecanismo de
`protect`/`restore` guarda cada token bajo un centinela `\x00` y luego escapa
el HTML, así que lo que el estudiante ve en los veintiséis bloques de código no
es Python resaltado sino esto:

```text
♦0♦
400">from __future__ 400">import annotations
400">import json
```

Los `♦` son los `\x00` literales —cuatro en el archivo, que además hacen que
`grep` lo trate como binario— y los `400">` son los restos de los `<span
class="text-pink-400">` que el escape partió por la mitad. Quitar ese
resaltador y dejar el de LP-CORE, que usa Prism, no es una mejora que se cuele
por la puerta de atrás: es la deduplicación, y arreglar el bloque de código es
su consecuencia.

## La receta

Un JSON por módulo en `recetas/`. Rutas relativas a la raíz del repositorio,
para que el resultado no dependa de desde dónde se invoque:

```jsonc
{
  "base":    "../../Usta 2026II/…/lp-base.html",  // la plantilla vive en el otro curso
  "piezas":  "build/migracion/m11",               // lo intermedio, no se versiona
  "salida":  "11_Python_para_APIS_IA_Contenedores_y_Docker.html",  // el nombre de siempre
  "componentes": "scripts/migracion/componentes/modulo_3.jsx",  // opcional: los propios
  "config":  { /* lo que el App lee: titulo, ra, horas, asignatura, lema, stack… */ },
  "secciones": [ { "id": "vms", "componente": "VmsSection",
                   "titulo": "3. Contenedores vs máquinas virtuales",
                   "icono": "Layers" } ]
}
```

`componentes` sólo lo usa la familia `curriculum`, y es una ruta a un archivo
del repositorio, no de `build/`: lo que se escribe a mano tiene que versionarse.

`config.stack` es el pie de la barra lateral, y se copia del syllabus —de la
fila de esa semana— para que el capítulo y el syllabus no puedan decir cosas
distintas. Antes esa línea la escribía `lp-base.html` a mano, y decía
«Pseudocódigo · Python · R · VBA»: los lenguajes de Lógica de Programación
Financiera, en un curso que sólo usa uno de los cuatro. Estuvo así en los trece
capítulos publicados hasta agosto de 2026, y nadie lo vio, porque son diez
píxeles al pie del menú —que es donde mejor se esconde una cosa falsa—.

`montar.py` comprueba cuatro cosas de la receta antes de montar, y las cuatro
por el mismo motivo: fallaban sin avisar.

- **Los iconos.** Salen del objeto `Icons`, que los declara en **dos** sitios:
  el literal `const Icons = {…}` y el `Object.assign(Icons, {…})` con que
  `lp-core-extra.jsx` lo amplía. Son diecisiete, no siete; mirar sólo el primero
  lleva a concluir que las recetas están llenas de nombres inventados, y no lo
  están. `renderIcon` devuelve `null` para un nombre que no conoce, así que un
  icono mal escrito dejaba la sección sin icono y sin error de consola.
- **El nombre del componente.** Si coincide con algo que la plantilla ya
  declara, sale declarado dos veces y Babel no compila la página. Y no basta
  con confiar en la poda: precisamente porque la receta lo nombra, `podar` lo
  da por vivo y no lo retira. Pasó con `PortadaSection`, que es una de las
  secciones de muestra de LPF.
- **Que la receta traiga `stack`.** Sin él, el pie de la barra lateral diría
  `undefined`.
- **Que la plantilla siga trayendo la línea que se sustituye.** Si LP-CORE la
  cambia, la sustitución no encuentra nada y los trece capítulos volverían a
  publicar los lenguajes del otro curso, en silencio y otra vez.

La poda tenía además un defecto silencioso, corregido en agosto de 2026: cada
declaración muerta llegaba «hasta donde empieza la siguiente», y eso incluía el
comentario que abre el bloque generado. La última constante de la plantilla se
llevaba por delante el `=== GRÁFICAS INICIO ===` —los módulos 1, 2, 10, 11 y 12
estaban publicados sin él— y, en los módulos sin gráficas, el
`=== SECCIONES INICIO ===`. No rompía nada porque `montar.py` siempre parte de
`lp-base.html`, pero dejaba el archivo con un centinela de cierre y ninguno de
apertura. Ahora los centinelas cortan también.

## Dónde está la plantilla, y las citas

`montar.py` busca `lp-base.html` en este orden: la variable `LP_BASE` (si está puesta,
es la única que se prueba), la ruta de la receta contra este checkout y la misma ruta
contra la carpeta principal del repositorio. La receta la nombra relativa a la raíz
(`../../Usta 2026II/…`), que desde un worktree cae dentro de `.claude/`; desde la
carpeta principal no cambia nada.

```bash
LP_BASE="/ruta/a/_plantilla/lp-base.html" python3 scripts/migracion/montar.py scripts/migracion/recetas/modulo_1.json
```

Desde noviembre de 2026 `lp-base.html` trae `Cita`, `Referencias` y `Fuente`, y también
la isla de referencias de su demo. `montar.py` quita esa isla y **conserva la del
capítulo** si ya tenía una, para que remontar sin cambios siga sin cambiar el archivo.
Si las citas cambiaron, después de montar va
`python3 scripts/fuentes/estampar_referencias.py N`. Cómo se cita en el `courseData`
—`<Cita k='…' loc='…'/>` en la prosa o en el pie de una gráfica, y `referencias: true`
en la última lección— está en `scripts/fuentes/README.md`.

## Lo que no se automatiza, y por qué

`convertir.py` **se niega a adivinar** el lenguaje de un bloque cuando la
heurística no da una respuesta clara: lo etiqueta `text` y deja un
`/* TODO revisar lang */`. Resaltar con la gramática equivocada despista más
que no resaltar, y un aviso obliga a mirarlo. `convertir_datos.py` usa la misma
heurística, pero sólo cuando hace falta: el módulo 2 declara el lenguaje de sus
seis bloques y el módulo 1 no declara ninguno.

Tampoco se toca el contenido. Los defectos heredados **se conservan a
propósito**, porque arreglarlos sería editar el material y no migrarlo:

- La etiqueta «End-to-End» de la gráfica de la pirámide del módulo 10 se sale
  21 px: el `margin.l` es 50 y la etiqueta mide 70. (Las gráficas de los
  módulos 1 y 2 sí llevan `automargin`, porque se generan de cero y no hay nada
  que conservar.)
- Las líneas de la ventana de logs del módulo 12 se juntan en un párrafo:
  `.log-window` no fija `white-space`. El original hace lo mismo.
- El módulo 1 trae un `U+FFFD` literal —el carácter de reemplazo— donde el
  checklist de la síntesis debería llevar su emoji. Se ve igual en el original
  publicado. El guion avisa y no lo toca.

### Las dos excepciones, y por qué lo son

Dos cosas sí cambian, y en ambos casos porque **la traducción les quita el
sentido que tenían**:

- **La felicitación de las justificaciones.** En el heredado, `feedback` sólo se
  veía al acertar —fallar daba un «❌ Incorrecto» genérico y dejaba reintentar—.
  El `Quiz` de LP-CORE la enseña a todo el mundo al enviar, así que «✅
  Correcto» le estaría diciendo a quien acaba de fallar que acertó. Se recorta
  la felicitación y se queda la explicación, que es lo que se quería guardar.
- **El emoji de cabecera de `analogy` y `warning`.** Es lo único que distingue
  un aviso de un consejo, porque la etiqueta cambia de una sección a otra
  («Error Común», «Consideración», «Seguridad», «Tip Moderno»). Así que elige
  el tipo de `Box` y se descarta **sólo cuando hay etiqueta**, que es cuando
  `Box` dibuja su propio icono; si no la hay, se conserva, porque es la única
  señal visual que le queda a la caja.

`auditar.py` conoce estas dos excepciones y no las cuenta como pérdida. Todo lo
demás que falte lo señala.

En la familia `<article id>` hay una tercera, y por el mismo motivo —la
traducción le quita el sentido que tenía—: **el cuestionario**. Ver arriba: sus
radios sólo se sostenían sobre un guion que no se lleva, y sin él la respuesta
correcta se veía en negrita antes de contestar.

La del cuestionario vale también para el módulo 4, con un matiz: allí la
justificación **sí** se veía siempre, pero con un «Respuesta Incorrecta» encima
que le quitaba el filo al «Correcto.» de después. LP-CORE no pone ese
contrapeso, así que la felicitación se recorta igual. Por eso el pictograma es
opcional en `FELICITACION`: el módulo 4 abre con «Correcto.» a secas.

Y una cuarta en los módulos 3 y 6, otra vez por lo mismo: **«el panel
derecho»**. El texto manda al estudiante a un panel lateral que en LP-CORE no
existe, porque la sección es una columna. A dónde pasa a señalar depende de qué
había en ese panel, y no es lo mismo en los dos: en el 3 llevaba el Constructor
IA —«ingresa tu API Key en el panel derecho»—, así que dice «el constructor de
abajo»; en el 6 **no había panel ninguno** —su App pinta el bloque de código
debajo del contenido, y «copie el código del panel derecho» es un resto de una
maqueta anterior—, así que dice «el bloque de abajo», que es donde el código
sigue estando. Es la frase entera lo que cambia de referente, no el sentido de
lo que enseña.

El cambio de delimitador de las fórmulas y el escape del `<` suelto no son
excepciones: son del mismo orden que `class` → `className`. El problema es del
destino, no del origen.

## Sobre `auditar.py`

**Sólo cubre la familia `courseData`**, que es la que tiene el origen ya
estructurado en `datos.json`. Para la familia `<article id>` la comprobación de
agosto de 2026 se hizo aparte, contando el texto del artículo de origen —con
los `<pre>` apartados, porque dentro hay `<` de código— contra el JSX crudo. Lo
que faltaba era, palabra por palabra, lo que la migración quita a propósito: el
«Copiar» de la barra, el «Anterior / Siguiente» del pie, las letras `A) B) C)`
que el heredado también borra al cargar, el «Ver Respuesta y Retroalimentación»
que absorbe el `Quiz`, y los `<h2>` que ahora pinta el App.

Compara el `courseData` extraído con el JSX emitido: cada palabra del origen
tiene que aparecer, con su frecuencia, en la sección o en las gráficas. Cazó
que la salida de un bloque se estaba inyectando como JSX —una del módulo 2 dice
`🐍 Original: <class 'datetime.datetime'>`, y ese `<class …>` Babel lo abre como
etiqueta—, con lo que el módulo 2 no habría compilado.

**No intenta interpretar el JSX**, y ahí está la gracia. Tres versiones
anteriores del guion daban falsos positivos por lo mismo: quitar «etiquetas»
con una expresión regular destroza el código —`if p_value < alpha:` abre una
que nunca cierra— y destroza el propio JSX, donde `<Accordion items={[…(<>`
tiene su primer `>` a cincuenta caracteres del principio. Se compara texto
crudo contra texto crudo, deshaciendo sólo los escapes que aplica el guion.

Dos trampas más que costaron su rato, por si alguien toca el guion:

- Filtrar los emojis por `unicodedata.category(c).startswith("S")` se lleva por
  delante `<` y `>`, que son `Sm`, y pega las etiquetas a las palabras. Hay que
  filtrar sólo la categoría `So`.
- La comilla invertida tiene que separar: sin ella, la primera palabra de cada
  ``code={`…`` se queda pegada al acento y no casa con la del origen.
