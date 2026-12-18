#!/usr/bin/env python3
"""
Verifica las fuentes de los capítulos de Python para APIs e IA: las reglas 26
a 32 del `verificar.py` de Lógica de Programación Financiera (LPF), que aquí
viven solas porque el resto de aquel verificador —cuota de ejercicios E1–E8,
CodeTabs en cuatro lenguajes, cotejo del pseudocódigo— es de LPF y no de este
curso. Se conservan los números para que una regla se llame igual en los dos.

    26 · toda clave citada es literal, está en referencias.json y en la isla
    27 · la isla trae lo citado y nada más, y hay un único <Referencias /> en
         la última lección
    28 · la isla es la que el estampador escribiría hoy: huella (¿cambió lo que
         entra?) y sello (¿alguien la editó a mano?); con --con-pandoc, además,
         se vuelve a formatear y se compara
    29 · las entradas de referencias.json se pueden verificar (autor, título,
         DOI/ISBN/URL, fecha de consulta) y no traen campos privados. Corre una
         vez, sobre el archivo; lo que falta es falla solo si alguien la cita
    30 · figura sin fuente (aviso, vía comprobar_fuentes.js)
    31 · cada pasaje citado tiene su fila leída en _fuentes/afirmaciones/NN.yaml,
         y el ancla de cada fila sigue en el capítulo
    32 · entidad o norma sin cita (aviso, vía comprobar_fuentes.js)

Las funciones de las reglas son las de LPF copiadas sin cambios de lógica (ver
la nota de cada una, con las pruebas negativas que se hicieron allí); las de
este curso están en `pruebas_fuentes.py`, una o más por regla.

Uso:
    python3 scripts/fuentes/verificar_fuentes.py                  # todos los capítulos
    python3 scripts/fuentes/verificar_fuentes.py 1                # por número
    python3 scripts/fuentes/verificar_fuentes.py 1_Python_para_APIS_IA.html
    python3 scripts/fuentes/verificar_fuentes.py --fuentes DIR    # otra carpeta de fuentes
    python3 scripts/fuentes/verificar_fuentes.py --con-pandoc     # además, reformatea la isla
    python3 scripts/fuentes/verificar_fuentes.py --sin-avisos     # sin las reglas 30 y 32

Devuelve 0 si todo pasa (los avisos no cuentan), 1 si algo falla y 2 si se le
pasó una opción que no existe.
"""

import re
import subprocess
import sys
from pathlib import Path

# Siempre, y no solo si falla el primer import: la regla 28 importa además
# `estampar_referencias`, y desde otro directorio no lo encontraría.
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fuentes  # noqa: E402

MATERIAL = fuentes.MATERIAL
ROJO, VERDE, AMAR, GRIS, FIN = "\033[31m", "\033[32m", "\033[33m", "\033[90m", "\033[0m"


def linea_de(texto, pos):
    return texto.count("\n", 0, pos) + 1


# ---------------------------------------------------------------------------
# Lo que sigue es el tramo de fuentes de `_plantilla/verificar.py` de LPF. Las
# fechas y los casos de las notas son los de allí, sobre los capítulos de LPF.
# ---------------------------------------------------------------------------

class Fuentes:
    """`referencias.json` y el estilo, leídos una vez para todos los capítulos."""

    def __init__(self, directorio=None):
        self.directorio = Path(directorio) if directorio else fuentes.DIR_FUENTES
        self.error = None
        self.entradas, self.indice, self.sha_csl = [], {}, None
        try:
            self.entradas = fuentes.leer_referencias(self.directorio)
            self.indice = fuentes.por_clave(self.entradas)
            self.sha_csl = fuentes.sha_csl(self.directorio)
        except fuentes.ErrorFuentes as e:
            self.error = str(e)


def _citas_del_capitulo(texto):
    """(claves en orden, {clave: línea de su primera cita}, problemas de lectura)."""
    citas, problemas = fuentes.citas_de(texto)
    lineas = {}
    for pos, _componente, claves, _loc in citas:
        for c in claves:
            lineas.setdefault(c, linea_de(texto, pos))
    return list(lineas), lineas, [f"línea {linea_de(texto, pos)}: {msg}" for pos, msg in problemas]


def _isla_del_capitulo(texto):
    """(bloque o None, error o None). El error es de forma: lo informa la 28."""
    try:
        return fuentes.leer_isla(texto), None
    except fuentes.ErrorFuentes as e:
        return None, str(e)


# ------------------------------------------------------ 26 · clave citada existe
# Negativas del 2026-11-10: «ficticio_autor2019» escrito «ficticio_autor2091»
# falla dos veces (no está en referencias.json ni en la isla); `k={clave}` falla
# por no ser literal; una segunda cita, a una clave que sí está en
# referencias.json, falla hasta que se vuelve a estampar; `k="a; b"` con `loc`
# falla por no decir de cuál de las dos es la página; `fuente={miFuente}` en un
# `ChartFrame` falla por lo mismo que `k={clave}`; y «Ficticio_Ley2009», con
# mayúsculas, falla por no ser una clave. Con los centinelas duplicados no dice
# nada de la isla: eso lo dice la 28, una sola vez.
def clave_citada_inexistente(texto, fnt):
    claves, lineas, problemas = _citas_del_capitulo(texto)
    isla, isla_ilegible = _isla_del_capitulo(texto)
    en_isla = isla["entradas"] if isla else {}
    for c in claves:
        if c not in fnt.indice:
            problemas.append(f"línea {lineas[c]}: se cita «{c}», que no está en "
                             f"{fuentes.ARCHIVO_REFERENCIAS}; ¿falta en la colección de Zotero, "
                             f"o exportar con exportar_zotero.py?")
        # Una isla que no se pudo leer la denuncia la 28, una vez; decir además
        # de cada cita que «no está en la isla» taparía ese único mensaje.
        if c not in en_isla and not isla_ilegible:
            problemas.append(f"línea {lineas[c]}: se cita «{c}», que no está en la isla de "
                             f"referencias del capítulo; ejecute estampar_referencias.py")
    return problemas


# ------------------------------------------------------ 27 · referencias exactas
# La lista tiene que ser exactamente lo citado. Una entrada de más es una obra
# que el capítulo dice haber usado y no usa; y la lista en otra lección que la
# última es una cita que lleva a una página donde no está su entrada, porque
# `Cita` manda siempre a `'ultima'`. Negativas del 2026-11-10: sin
# `<Referencias />` falla; con dos falla; con el único en la primera lección
# falla; al quitar una de las dos citas sin volver a estampar falla, por la
# entrada que sobra; y una isla en un capítulo que no cita nada, también. Los
# cinco capítulos reales, sin citas y sin isla, pasan.
def _ultima_leccion(limpio):
    """(nombre, inicio, fin) del componente de la última lección, o None."""
    m = re.search(r"const\s+curriculum\s*=\s*\[(.*?)\n\s*\];", limpio, re.S)
    if not m:
        return None
    componentes = re.findall(r"component:\s*([A-Za-z0-9_]+)", m.group(1))
    if not componentes:
        return None
    d = re.search(r"\n {8}const\s+" + componentes[-1] + r"\s*=", limpio)
    if not d:
        return None
    # Hasta la siguiente declaración con la sangría de las del capítulo.
    fin = re.compile(r"\n {8}(?:const|let|var|function)\s").search(limpio, d.end())
    return componentes[-1], d.start(), fin.start() if fin else len(limpio)


def referencias_inexactas(texto):
    claves, _lineas, _ = _citas_del_capitulo(texto)
    isla, _ = _isla_del_capitulo(texto)
    zona, base = fuentes.zona_de_contenido(texto)
    limpio = fuentes.sin_comentarios(zona)
    listas = [m.start() for m in re.finditer(r"<Referencias(?=[\s/>])", limpio)]
    problemas = []

    if isla is not None:
        en_isla = list(isla["entradas"])
        sobran = sorted(set(en_isla) - set(claves))
        if sobran:
            problemas.append(f"la isla de referencias trae {len(sobran)} entradas que el capítulo "
                             f"no cita: {', '.join(sobran)}; ejecute estampar_referencias.py")
        if sorted(isla["orden"]) != sorted(en_isla):
            problemas.append("en la isla de referencias, `orden` y `entradas` no traen las "
                             "mismas claves; ejecute estampar_referencias.py")

    if not claves:
        for pos in listas:
            problemas.append(f"línea {linea_de(texto, base + pos)}: hay un <Referencias /> y el "
                             f"capítulo no cita nada; la lista saldría vacía")
        return problemas

    if not listas:
        problemas.append(f"el capítulo cita {len(claves)} fuentes y no tiene <Referencias />: "
                         f"las citas no llevan a ninguna parte")
        return problemas
    if len(listas) > 1:
        donde = ", ".join(str(linea_de(texto, base + pos)) for pos in listas)
        problemas.append(f"hay {len(listas)} <Referencias /> (líneas {donde}) y debe haber uno: "
                         f"dos listas son dos elementos con el mismo id=\"ref-…\"")
        return problemas
    ultima = _ultima_leccion(limpio)
    if ultima is None:
        problemas.append("no se encontró el componente de la última lección del `curriculum`: "
                         "no se pudo comprobar dónde está <Referencias />")
    elif not ultima[1] <= listas[0] < ultima[2]:
        problemas.append(f"línea {linea_de(texto, base + listas[0])}: <Referencias /> no está en "
                         f"`{ultima[0]}`, la última lección; las citas llevan a la última, y "
                         f"ahí no encontrarían su entrada")
    return problemas


# ------------------------------------------------------------ 28 · bloque al día
# La isla es una copia: de `referencias.json`, pasada por pandoc. Como toda
# copia, envejece sin avisar —se corrige un año en Zotero, se exporta, y el
# capítulo sigue mostrando el anterior— y se puede retocar a mano. La `huella`
# resume lo que entró y el `sello` lo que salió, y los dos se recalculan aquí
# sin pandoc. Negativas del 2026-11-10: cambiar una palabra de una entrada de
# la isla rompe el sello; cambiar el año de esa obra en una copia de
# `referencias.json`, o un byte de una copia de `apa-es.csl`, rompe la huella;
# duplicar el centinela LP-REFS INICIO falla; y mover la isla dentro del script
# Babel, también. Lo que la huella y el sello no ven —una isla retocada a mano
# con el sello vuelto a calcular— lo ve `--con-pandoc`, que la formatea otra vez:
# un «2.ª ed.» cambiado por «3.ª ed.» y sellado de nuevo pasa sin la opción y
# falla con ella. Y un `<em>` escrito sin escapar, con el JSON intacto, falla
# por no estar escrita como la escribe el estampador.
def bloque_desactualizado(ruta, texto, fnt, con_pandoc=False):
    """(problemas, avisos) de la isla de referencias del capítulo."""
    isla, error = _isla_del_capitulo(texto)
    if error:
        return [error], []
    if isla is None:
        return [], []
    problemas, avisos = [], []

    mal_puesta = fuentes.isla_bien_puesta(texto)
    if mal_puesta:
        problemas.append(mal_puesta)
    if isla.get("v") != fuentes.VERSION:
        problemas.append(f"la isla de referencias es de la versión {isla.get('v')} del formato "
                         f"y este verificador lee la {fuentes.VERSION}; ejecute estampar_referencias.py")
        return problemas, avisos
    for clave, entrada in isla["entradas"].items():
        campos = entrada if isinstance(entrada, dict) else {}
        if not all(isinstance(campos.get(c), str) and campos.get(c)
                   for c in ("autor", "anio", "html", "plano")):
            problemas.append(f"la entrada «{clave}» de la isla no trae autor, anio, html y plano")
        elif not all(fuentes.solo_etiquetas_permitidas(campos[c]) for c in ("autor", "anio", "html")):
            problemas.append(f"la entrada «{clave}» de la isla trae etiquetas distintas de "
                             f"em, i, sup, sub y a[href]")
    if fuentes.sello(isla) != isla.get("sello"):
        problemas.append("la isla de referencias se editó a mano: su sello no corresponde a su "
                         "contenido. Las entradas se corrigen en Zotero; después, "
                         "exportar_zotero.py y estampar_referencias.py")
    tramo = fuentes.tramo_isla(texto)
    if texto[tramo[0]:tramo[1]] != fuentes.texto_de_isla(isla):
        problemas.append("la isla de referencias no está escrita como la escribe "
                         "estampar_referencias.py (sangría, orden de los campos o un `<` sin "
                         "escapar); vuelva a estamparla")

    claves, _lineas, ilegibles = _citas_del_capitulo(texto)
    faltan = [c for c in claves if c not in fnt.indice]
    if fnt.error:
        avisos.append(f"referencias — {fnt.error}: no se pudo recalcular la huella de la isla")
    elif faltan or ilegibles:
        pass                    # ya lo dice la regla 26; sin esas entradas no hay huella que comparar
    elif fuentes.huella([fnt.indice[c] for c in claves], fnt.sha_csl) != isla.get("huella"):
        problemas.append(f"la isla de referencias está desactualizada: cambió alguna fuente "
                         f"citada en {fuentes.ARCHIVO_REFERENCIAS}, el estilo "
                         f"{fuentes.ARCHIVO_CSL} o el conjunto de citas. Ejecute "
                         f"estampar_referencias.py")
    elif con_pandoc:
        import estampar_referencias
        try:
            esperado, _ = estampar_referencias.bloque_para(texto, fnt.entradas, fnt.directorio)
        except estampar_referencias.SinPandoc as e:
            avisos.append(f"referencias — {e}: no se pudo volver a formatear la isla")
        except (estampar_referencias.Fallo, fuentes.ErrorFuentes) as e:
            problemas.append(f"al volver a formatear la isla con pandoc: {e}")
        else:
            if esperado != isla:
                distintas = sorted(c for c in esperado["entradas"]
                                   if esperado["entradas"][c] != isla["entradas"].get(c))
                problemas.append("la isla de referencias no es la que pandoc produce hoy"
                                 + (f" (difieren: {', '.join(distintas)})" if distintas else
                                    " (difiere el orden)")
                                 + "; ejecute estampar_referencias.py")
    return problemas, avisos


# ----------------------------------------------------------- 29 · entrada verificable
# Corre una vez, sobre `referencias.json`, como la 13 sobre la plantilla. Una
# entrada sin autor o sin título no se puede citar; una sin DOI, ISBN ni URL no
# se puede ir a buscar; y una página web sin fecha de consulta no dice qué
# versión se leyó. La lista blanca es lo único que impide que un resumen o una
# nota de lectura del docente acabe en un repositorio público. Negativas del
# 2026-11-10, sobre copias de `pruebas_fuentes/`: quitar `author` falla; quitar
# el ISBN del libro falla; quitar `accessed` de la página web falla (y no de la
# que tiene DOI); añadir `abstract` falla; repetir una clave falla; desordenar
# las entradas falla; y sin `referencias.json` en la carpeta, también. La isla
# de la demo se probó igual: cambiar un año del accesorio sin volver a ejecutar
# `estampar_referencias.py --demo` falla aquí, antes de mirar ningún capítulo.
#
# Desde ese mismo día, con la bibliografía del curso ya exportada, lo que falta
# para verificar una entrada —autor, título, identificador, fecha de consulta—
# solo falla si algún capítulo la cita. `becerra1996` es un libro impreso sin
# ISBN que está en el syllabus y que nadie cita: bloquear por él era obligar a
# sacarlo de la bibliografía o a inventarle un identificador. Lo que se publica
# tal cual —la clave, la lista blanca, el orden, los repetidos— falla siempre.
# Negativas del 2026-11-10: `becerra1996` sin citar avisa y no falla; citado en
# una copia del capítulo 1, falla; un `abstract` en esa misma entrada, sin
# citarla, falla igual; `psf2026flotante`, que sí se cita, falla al quitarle el
# autor; y una página web que nadie cita avisa al quitarle la fecha de consulta.
def claves_citadas_en_el_material(rutas):
    """Las claves que cita algún capítulo: los del material y los que se verifican."""
    citadas = set()
    for ruta in set(fuentes.capitulos()) | set(rutas):
        try:
            citadas.update(fuentes.claves_citadas(Path(ruta).read_text(encoding="utf-8")))
        except OSError:
            pass
    return citadas


def entradas_no_verificables(fnt, citadas=frozenset()):
    """(problemas, avisos) de `referencias.json`."""
    if fnt.error:
        return [fnt.error], []
    problemas, avisos = [], []
    for clave, problema, clase in fuentes.problemas_del_archivo(fnt.entradas):
        if clase == "forma" or clave in citadas:
            problemas.append(f"{clave}: {problema}" + (" — y se cita" if clase != "forma" else ""))
        else:
            avisos.append(f"{clave}: {problema} (nadie la cita todavía)")
    return problemas, avisos


# ------------------------------------------------------------ 31 · afirmación leída
# La isla dice cómo se escribe una referencia; no dice que alguien haya leído lo
# que se le atribuye. Eso está en el vault, que es privado: una nota por
# afirmación, con el pasaje de la fuente. `registrar_afirmaciones.py` saca de
# ahí lo que puede publicarse —qué pasaje del capítulo, qué fuente, qué lugar
# de ella, quién lo leyó y cuándo, y el sha256 del extracto— a
# `_fuentes/afirmaciones/NN.yaml`, y esta regla lo cruza con el capítulo.
#
# Negativas del 2026-11-10, sobre una copia del capítulo 1 con sus seis citas,
# la isla y una copia del registro: cambiar `loc="cap. 15"` por `loc="cap. 14"`
# falla, porque nadie leyó ese capítulo; una séptima cita, a una fuente que
# está en referencias.json y estampada, falla por no tener fila; cambiar en el
# texto «tiene 53 bits de precisión» por «tiene 52…» falla, porque el ancla ya
# no está; vaciar `leido.fecha` de una fila falla; borrar el registro falla;
# añadirle a una fila un campo `extracto` falla, y con razón: es lo único que
# no puede publicarse. Quitar una cita y dejar su fila avisa y no falla. Y
# `loc` con espacio duro pasa contra el «cap. 15» del registro. Un registro
# retocado a mano —un valor sin comillas— falla diciendo en qué línea; y un
# ancla que solo queda dentro de un comentario del capítulo no cuenta.
#
# La regla nació fallando: al escribir el piloto, un salto de renglón quedó en
# medio de «guarda los importes como enteros con escala» y el ancla dejó de
# encontrarse, con el texto intacto. Por eso los saltos se igualan a un espacio
# antes de buscar, y un ancla partida entre dos renglones pasa.
def afirmaciones_sin_registro(ruta, texto, fnt):
    """(problemas, avisos) del cruce entre las citas del capítulo y su registro."""
    citas, ilegibles = fuentes.citas_de(texto)
    pares = {}
    for pos, _componente, claves, loc in citas:
        for c in claves:
            pares.setdefault((c, fuentes.sin_espacio_duro(loc)), linea_de(texto, pos))
    nn = fuentes.numero_de_capitulo(ruta.name)
    if nn is None:
        return [], ([f"afirmaciones — «{ruta.name}» no empieza por el número del capítulo: no "
                     f"se sabe qué registro le corresponde y no se comprobó"] if pares else [])
    try:
        filas = fuentes.leer_registro(nn, fnt.directorio)
    except fuentes.ErrorFuentes as e:
        return [str(e)], []
    nombre = f"{fuentes.DIR_AFIRMACIONES}/{nn}.yaml"
    if filas is None:
        if not pares:
            return [], []
        return [f"el capítulo cita {len(pares)} pasajes y no existe {nombre}: no hay constancia "
                f"de que nadie los haya leído. Ejecute registrar_afirmaciones.py"], []

    problemas, avisos = [], []
    zona, _ = fuentes.zona_de_contenido(texto)
    # El ancla es texto literal del capítulo, salvo por dónde se parte el
    # renglón: eso no lo ve quien lee (ver `sin_saltos`).
    limpio = fuentes.sin_saltos(fuentes.sin_comentarios(zona))
    permitidos = set(fuentes.CAMPOS_FILA) | {"leido", "extracto_sha256"}
    respaldados, vistos = set(), set()
    for f in filas:
        ident = f.get("id") or "(sin id)"
        if ident in vistos:
            problemas.append(f"{nombre}: el id «{ident}» está repetido")
        vistos.add(ident)
        de_mas = sorted(set(f) - permitidos)
        if de_mas:
            problemas.append(f"{nombre}, fila {ident}: trae campos que el registro no lleva "
                             f"({', '.join(de_mas)}). El extracto de la fuente no se publica: "
                             f"vuelva a generarlo con registrar_afirmaciones.py")
        if not re.fullmatch(r"[0-9a-f]{64}", str(f.get("extracto_sha256", ""))):
            problemas.append(f"{nombre}, fila {ident}: `extracto_sha256` no es un sha256")
        leido = f.get("leido") if isinstance(f.get("leido"), dict) else {}
        leida = all(str(leido.get(c, "")).strip() for c in fuentes.CAMPOS_LEIDO)
        if not leida:
            problemas.append(f"{nombre}, fila {ident}: no dice quién leyó el pasaje, cuándo y "
                             f"por qué medio (`leido`)")
        ancla = str(f.get("ancla", ""))
        if not ancla.strip():
            problemas.append(f"{nombre}, fila {ident}: no tiene `ancla`")
        elif fuentes.sin_saltos(ancla) not in limpio:
            problemas.append(f"{nombre}, fila {ident}: su ancla «{ancla}» ya no está en el "
                             f"capítulo. El texto que se respaldó con «{f.get('clave')}» cambió: "
                             f"hay que volver a leerlo contra la fuente y actualizar la nota")
        par = (f.get("clave"), fuentes.sin_espacio_duro(f.get("loc", "")))
        if par in pares:
            if leida:
                respaldados.add(par)
        else:
            avisos.append(f"afirmaciones — {nombre}, fila {ident}: respalda «{par[0]}"
                          f"{', ' + par[1] if par[1] else ''}», que el capítulo ya no cita")
    for (clave, loc), linea in sorted(pares.items(), key=lambda x: x[1]):
        if (clave, loc) not in respaldados:
            problemas.append(f"línea {linea}: se cita «{clave}{', ' + loc if loc else ''}» y ninguna "
                             f"fila leída de {nombre} lo respalda: no hay constancia de que "
                             f"alguien haya ido a ese pasaje")
    return problemas, avisos


# ----------------------------------- 30 y 32 · figuras y menciones sin fuente
# Las dos viven en `comprobar_fuentes.js`, por lo mismo que la 21: hay que saber
# qué es texto y qué es código, y qué elemento envuelve a cuál. Y las dos son
# avisos resumidos en una línea por capítulo: el día que se escribieron había
# 67 figuras sin fuente y 8 menciones en los cinco capítulos, y ochenta líneas
# de aviso son ochenta líneas que nadie lee. Lo revisado se calla con
# `fuente-ok` y el motivo, en su línea o en la anterior.
#
# Negativas del 2026-11-10, sobre una copia del capítulo 1: su `ChartFrame` sin
# `fuente` avisa y con `fuente={{ propia: true }}` deja de avisar; una tabla
# avisa y con un `<Fuente propia />` detrás de su envoltorio deja de avisar;
# «La Superintendencia Financiera certifica la tasa de usura» en un párrafo
# avisa dos veces, con un `<Cita>` en el mismo párrafo no avisa, dentro de un
# `<Ilustrativo>` tampoco, y con `fuente-ok` en la línea anterior tampoco;
# «mediante» y «aviso» no cuentan como DIAN ni ISO.
NOMBRES_DE_FIGURA = {"ChartFrame": "gráficas", "table": "tablas", "figure": "figuras", "svg": "diagramas"}


def fuentes_sin_declarar(ruta):
    """Los avisos de las reglas 30 y 32, una línea por regla."""
    guion = Path(__file__).resolve().parent / "comprobar_fuentes.js"
    if not guion.exists():
        return ["fuentes — falta scripts/fuentes/comprobar_fuentes.js, no se comprobaron las reglas 30 y 32"]
    try:
        r = subprocess.run(["node", str(guion), str(ruta)], capture_output=True, text=True, timeout=180)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return ["fuentes — no se pudo ejecutar Node, no se comprobaron las reglas 30 y 32"]
    if r.returncode == 0:
        return []
    if r.returncode == 2:
        return [f"fuentes — no se pudieron comprobar las reglas 30 y 32: {(r.stderr or r.stdout).strip()[:200]}"]
    figuras, menciones = [], []
    for linea in r.stdout.splitlines():
        partes = linea.split(":", 4)
        if len(partes) == 5 and partes[2] == "30":
            figuras.append((partes[1], partes[3]))
        elif len(partes) == 5 and partes[2] == "32":
            menciones.append((partes[1], partes[4]))
    avisos = []
    if figuras:
        por_clase = {}
        for _linea, clase in figuras:
            por_clase[clase] = por_clase.get(clase, 0) + 1
        desglose = ", ".join(f"{n} {NOMBRES_DE_FIGURA.get(c, c)}" for c, n in sorted(por_clase.items()))
        lineas = ", ".join(l for l, _ in figuras[:12]) + (f" y {len(figuras) - 12} más" if len(figuras) > 12 else "")
        avisos.append(f"figura sin fuente — {len(figuras)} no dicen de dónde salen sus datos "
                      f"({desglose}), en las líneas {lineas}. Va `fuente` en el ChartFrame o un "
                      f"<Fuente> a continuación; lo revisado se calla con «fuente-ok»")
    if menciones:
        lista = "; ".join(f"línea {l}, «{t}»" for l, t in menciones[:8]) \
            + (f"; y {len(menciones) - 8} más" if len(menciones) > 8 else "")
        avisos.append(f"entidad o norma sin cita — {len(menciones)} menciones sin <Cita> en su "
                      f"párrafo ni <Ilustrativo>: {lista}")
    return avisos


# ---------------------------------------------------------------- el recorrido

def verificar(ruta, fnt, con_pandoc=False, con_avisos=True):
    """(problemas, avisos) de un capítulo."""
    texto = Path(ruta).read_text(encoding="utf-8")
    problemas, avisos = [], []

    # 26 · toda clave citada es literal, está en referencias.json y en la isla
    problemas += [f"cita — {f}" for f in clave_citada_inexistente(texto, fnt)]

    # 27 · la isla trae lo citado y nada más; un único <Referencias /> al final
    problemas += [f"referencias — {f}" for f in referencias_inexactas(texto)]

    # 28 · la isla es la que el estampador escribiría hoy
    p28, a28 = bloque_desactualizado(ruta, texto, fnt, con_pandoc)
    problemas += [f"referencias — {f}" for f in p28]
    avisos += a28

    # 31 · cada pasaje citado tiene constancia de lectura, y su ancla sigue ahí
    p31, a31 = afirmaciones_sin_registro(Path(ruta), texto, fnt)
    problemas += [f"afirmaciones — {f}" for f in p31]
    avisos += a31

    # 30 y 32 · figuras sin fuente, y entidades o normas sin cita (avisos)
    if con_avisos:
        avisos += fuentes_sin_declarar(ruta)
    return problemas, avisos


def rutas_de(args):
    """(capítulos pedidos, argumentos que no nombran ninguno)."""
    if not args:
        return fuentes.capitulos(), []
    por_numero = {fuentes.numero_de_capitulo(p.name): p for p in fuentes.capitulos()}
    rutas, malos = [], []
    for a in args:
        p = Path(a)
        if a.isdigit():
            hallado = [por_numero[f"{int(a):02d}"]] if f"{int(a):02d}" in por_numero else []
        elif p.exists():
            hallado = [p]
        else:
            hallado = sorted(MATERIAL.glob(a))
        if not hallado:
            malos.append(a)
        rutas.extend(h for h in hallado if h not in rutas)
    return rutas, malos


def main(argv=None):
    # Una opción que no se conoce no se ignora: un `--fuente DIR` mal escrito
    # tomaría DIR por un capítulo y verificaría contra las fuentes de verdad.
    banderas = {"--con-pandoc", "--sin-avisos"}
    args, opciones, malas = [], {}, []
    argv = sys.argv[1:] if argv is None else argv
    i = 0
    while i < len(argv):
        a = argv[i]
        nombre, _, pegado = a.partition("=")
        if not a.startswith("--"):
            args.append(a)
        elif a in banderas:
            opciones[a] = True
        elif nombre == "--fuentes" and pegado:
            opciones[nombre] = pegado
        elif a == "--fuentes" and i + 1 < len(argv) and not argv[i + 1].startswith("--"):
            opciones[a] = argv[i + 1]
            i += 1
        else:
            malas.append(a)
        i += 1
    if malas:
        print(__doc__.strip().split("Uso:")[1].split("Devuelve")[0].rstrip(), file=sys.stderr)
        print(f"\n{ROJO}ERROR{FIN}: opción desconocida o sin valor {', '.join(malas)}; "
              f"no se verificó nada.", file=sys.stderr)
        return 2
    rutas, sin_capitulo = rutas_de(args)
    if sin_capitulo:
        print(f"{ROJO}ERROR{FIN}: no hay capítulo para {', '.join(sin_capitulo)}.", file=sys.stderr)
        return 2
    fnt = Fuentes(opciones.get("--fuentes"))

    # 29 · las entradas de referencias.json se pueden verificar. Una vez.
    fallos_previos = 0
    no_verificables, sin_citar = entradas_no_verificables(fnt, claves_citadas_en_el_material(rutas))
    if no_verificables or sin_citar:
        estado = f"{ROJO}FALLA{FIN}" if no_verificables else f"{AMAR}AVISO{FIN}"
        print(f"{estado} {fnt.directorio.name}/{fuentes.ARCHIVO_REFERENCIAS}")
        for p in no_verificables:
            print(f"        {ROJO}✗{FIN} {p}")
        for a in sin_citar:
            print(f"        {AMAR}!{FIN} {a}")
        print()
        fallos_previos += 1 if no_verificables else 0

    print(f"{GRIS}Fuentes: {fnt.directorio} · {len(fnt.entradas)} entradas{FIN}\n")
    fallos = 0
    for ruta in rutas:
        problemas, avisos = verificar(ruta, fnt, "--con-pandoc" in opciones,
                                      "--sin-avisos" not in opciones)
        estado = f"{ROJO}FALLA{FIN}" if problemas else (f"{AMAR}AVISO{FIN}" if avisos else f"{VERDE}OK   {FIN}")
        print(f"{estado}  {Path(ruta).name}")
        for p in problemas:
            print(f"        {ROJO}✗{FIN} {p}")
        for a in avisos:
            print(f"        {AMAR}!{FIN} {a}")
        fallos += 1 if problemas else 0
        print()

    if fallos:
        print(f"{ROJO}{fallos} de {len(rutas)} capítulos con problemas de fuentes.{FIN}")
        return 1
    if fallos_previos:
        print(f"{ROJO}Los {len(rutas)} capítulos pasan, pero falla {fuentes.ARCHIVO_REFERENCIAS} (arriba).{FIN}")
        return 1
    print(f"{VERDE}Los {len(rutas)} capítulos pasan las reglas de fuentes.{FIN}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
