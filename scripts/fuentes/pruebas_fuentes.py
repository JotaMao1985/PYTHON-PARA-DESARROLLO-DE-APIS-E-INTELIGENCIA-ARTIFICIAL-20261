#!/usr/bin/env python3
"""
Pruebas de las reglas 26 a 32 de `verificar_fuentes.py`: un caso base que pasa
limpio y, para cada regla, al menos una mutación que tiene que fallar (o
avisar, en la 30 y la 32) y, cuando hace falta, la que tiene que pasar.

Los capítulos reales todavía casi no citan: sin un capítulo de prueba, las
reglas pasarían sin haber mirado nada. El capítulo de prueba es sintético
—dos lecciones, dos citas a obras ficticias, un `<Referencias />` en la
última— y se escribe en una carpeta temporal con su `referencias.json`
(`pruebas/referencias.json`), su isla estampada con pandoc y su registro de
afirmaciones. No se toca nada del repositorio.

Uso:
    python3 scripts/fuentes/pruebas_fuentes.py

Devuelve 0 si todas pasan, 1 si alguna falla y 2 si falta pandoc (sin él no
hay isla que probar). Sin Node o sin Babel, las pruebas de la 30 y la 32 se
dan por omitidas y se dice.
"""

import copy
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import fuentes  # noqa: E402
import estampar_referencias  # noqa: E402
import verificar_fuentes as vf  # noqa: E402

ROJO, VERDE, AMAR, GRIS, FIN = "\033[31m", "\033[32m", "\033[33m", "\033[90m", "\033[0m"

# El `CodeBlock` con `outputs/*` es la regresión del 2026-11-11: ese `/*`, dentro
# de un programa, abría un comentario hasta el `*/` de más abajo y se tragaba
# el `<Referencias />` (ver `fuentes.sin_comentarios`).
#
# La sangría de ocho espacios no es decorativa: la regla 27 busca la última
# lección del `curriculum` como `\n        const Nombre =`, que es como la
# escribe `montar.py`.
CAPITULO = """<!DOCTYPE html>
<html lang="es">
<head><title>Capítulo de prueba</title></head>
<body>
    <div id="root"></div>
    <script type="text/babel">
        /* === LP-CORE INICIO — de prueba === */
        const Cita = () => null;
        /* === LP-CORE FIN === */
        const PrimeraSection = () => (
            <div className="prose-lp">
                <p>El dato de prueba sale de la obra ficticia <Cita k="ficticio_autor2019" loc="p. 12"/>.</p>
                <p>La página ficticia lo confirma <Cita k="ficticio_pagina2024" loc="sección 2"/>.</p>
                <CodeBlock title="Un programa" lang="shell" code={`ls outputs/*
# <Cita k="no_es_una_cita"/> dentro de un programa no cuenta`} />
            </div>
        );

        const UltimaSection = () => (
            <div className="prose-lp">
                <p>Cierre de la prueba.</p>
                <Referencias />
                {/* el «outputs/*» del programa de arriba no puede abrir un comentario hasta aquí */}
            </div>
        );
        const curriculum = [
            { id: 'a', title: '1. Primera', icon: 'BookOpen', component: PrimeraSection },
            { id: 'b', title: '2. Última', icon: 'BookOpen', component: UltimaSection },
        ];
        const App = () => { return null; };
        root.render(<App />);
    </script>
</body>
</html>
"""

FILAS = [
    {"id": "c01-s1-a01", "seccion": "1. Primera", "ancla": "El dato de prueba sale de la obra ficticia",
     "clave": "ficticio_autor2019", "loc": "p. 12", "tema": "prueba",
     "leido": {"fecha": "2026-11-11", "medio": "prueba", "por": "pruebas_fuentes.py"},
     "extracto_sha256": hashlib.sha256(b"uno").hexdigest()},
    {"id": "c01-s1-a02", "seccion": "1. Primera", "ancla": "La página ficticia lo confirma",
     "clave": "ficticio_pagina2024", "loc": "sección 2", "tema": "prueba",
     "leido": {"fecha": "2026-11-11", "medio": "prueba", "por": "pruebas_fuentes.py"},
     "extracto_sha256": hashlib.sha256(b"dos").hexdigest()},
]


def estampado(texto, entradas, directorio):
    """El capítulo con la isla que le pone el estampador."""
    bloque, _ = estampar_referencias.bloque_para(texto, entradas, directorio)
    return fuentes.poner_isla(texto, fuentes.texto_de_isla(bloque) if bloque else None)


class Banco:
    """Una carpeta temporal con un capítulo, sus fuentes y su registro."""

    def __init__(self):
        self.dir = Path(tempfile.mkdtemp(prefix="lp-pruebas-fuentes-"))
        self.fuentes = self.dir / "_fuentes"
        (self.fuentes / "afirmaciones").mkdir(parents=True)
        self.entradas = fuentes.leer_referencias(AQUI / "pruebas")
        self.capitulo = self.dir / "1_Python_para_APIS_IA.html"

    def correr(self, texto, entradas=None, filas=FILAS, csl_extra=b""):
        """(problemas, avisos) de verificar `texto` con esas fuentes y ese registro."""
        entradas = self.entradas if entradas is None else entradas
        (self.fuentes / "referencias.json").write_text(
            json.dumps(entradas, ensure_ascii=False, indent=2), encoding="utf-8")
        (self.fuentes / "apa-es.csl").write_bytes(fuentes.ruta_csl().read_bytes() + csl_extra)
        reg = fuentes.ruta_registro("01", self.fuentes)
        if filas is None:
            reg.unlink(missing_ok=True)
        else:
            reg.write_text(fuentes.texto_de_registro("01", filas), encoding="utf-8")
        self.capitulo.write_text(texto, encoding="utf-8")
        fnt = vf.Fuentes(self.fuentes)
        problemas, avisos = vf.verificar(self.capitulo, fnt)
        p29, a29 = vf.entradas_no_verificables(fnt, set(fuentes.claves_citadas(texto)))
        return problemas + [f"regla 29 — {p}" for p in p29], avisos + a29

    def limpiar(self):
        shutil.rmtree(self.dir, ignore_errors=True)


def main():
    if shutil.which("pandoc") is None:
        print(f"{ROJO}ERROR{FIN}: hace falta pandoc para estampar la isla de prueba.", file=sys.stderr)
        return 2
    banco = Banco()
    try:
        base = estampado(CAPITULO, banco.entradas, AQUI / "pruebas")
        # ¿Corren la 30 y la 32? Necesitan Node y @babel/core global.
        try:
            sin_node = subprocess.run(
                ["node", "-e", "require(require('child_process').execSync('npm root -g')"
                               ".toString().trim() + '/@babel/core')"],
                capture_output=True, timeout=60).returncode != 0
        except (FileNotFoundError, subprocess.TimeoutExpired):
            sin_node = True
        casos = []

        def caso(nombre, texto, espera, *, en="problemas", entradas=None, filas=FILAS,
                 csl_extra=b"", node=False):
            casos.append((nombre, texto, espera, en, entradas, filas, csl_extra, node))

        def sin(texto, a, b):
            assert texto.count(a) >= 1, f"la mutación no encuentra «{a}»"
            return texto.replace(a, b, 1)

        e = banco.entradas
        # El caso base, sin el libro que nadie cita: ese avisa a propósito (29).
        caso("base: todo en regla", base, None, entradas=e[:2])
        caso("una URL con tres barras no abre un comentario",
             sin(base, "<p>El dato de prueba", "<p>Con <code>sqlite:///trm.db</code>. El dato de prueba"),
             None, entradas=e[:2])

        # 26 · clave citada existe y es literal
        caso("26 · una clave mal escrita", sin(base, 'k="ficticio_autor2019"', 'k="ficticio_autor2091"'),
             "que no está en referencias.json")
        caso("26 · una clave que sale de una variable", sin(base, 'k="ficticio_autor2019"', "k={clave}"),
             "no escribe su clave como cadena literal")
        caso("26 · una cita nueva sin volver a estampar",
             sin(base, "<p>Cierre de la prueba.</p>",
                 '<p>Cierre de la prueba <Cita k="ficticio_sincitar1999"/>.</p>'),
             "que no está en la isla")

        # 27 · la lista es exactamente lo citado, una vez, en la última lección
        caso("27 · sin <Referencias />", sin(base, "<Referencias />", ""), "no tiene <Referencias />")
        caso("27 · <Referencias /> en la primera lección",
             sin(sin(base, "<Referencias />", ""), '<div className="prose-lp">\n                <p>El dato',
                 '<div className="prose-lp">\n                <Referencias />\n                <p>El dato'),
             "no está en `UltimaSection`")
        caso("27 · dos <Referencias />", sin(base, "<Referencias />", "<Referencias />\n<Referencias />"),
             "hay 2 <Referencias />")
        caso("27 · una cita quitada sin volver a estampar",
             sin(base, ' <Cita k="ficticio_pagina2024" loc="sección 2"/>', ""),
             "entradas que el capítulo no cita")

        # 28 · la isla no se edita a mano y está al día
        caso("28 · una palabra de la isla cambiada a mano", sin(base, "una obra que no existe", "una obra que sí existe"),
             "se editó a mano")
        otra = copy.deepcopy(e)
        otra[0]["issued"] = {"date-parts": [[2020]]}
        caso("28 · el año de una obra cambió en referencias.json", base, "está desactualizada", entradas=otra)
        caso("28 · el estilo cambió", base, "está desactualizada", csl_extra=b"\n<!-- un byte -->\n")
        caso("28 · dos islas", base.replace("</body>", fuentes.texto_de_isla(fuentes.leer_isla(base)) + "\n</body>"),
             "centinelas LP-REFS")

        # 29 · la entrada citada se puede verificar y no trae campos privados
        sin_autor = copy.deepcopy(e)
        del sin_autor[0]["author"]
        caso("29 · la obra citada sin autor", base, "sin autor", entradas=sin_autor)
        con_resumen = copy.deepcopy(e)
        con_resumen[2]["abstract"] = "apuntes del docente"
        caso("29 · un abstract, aunque nadie cite la obra", base, "fuera de la lista blanca", entradas=con_resumen)
        caso("29 · el libro sin ISBN que nadie cita solo avisa", base, "nadie la cita todavía", en="avisos")

        # 31 · cada pasaje citado tiene su fila leída y el ancla sigue ahí
        caso("31 · otra página de la misma obra", sin(base, 'loc="p. 12"', 'loc="p. 13"'),
             "ninguna fila leída")
        caso("31 · el texto respaldado cambió", sin(base, "El dato de prueba sale", "El dato de ensayo sale"),
             "ya no está en el capítulo")
        caso("31 · sin registro", base, "no existe afirmaciones/01.yaml", filas=None)
        sin_lectura = copy.deepcopy(FILAS)
        sin_lectura[0]["leido"]["fecha"] = ""
        caso("31 · una fila sin fecha de lectura", base, "no dice quién leyó", filas=sin_lectura)
        con_extracto = copy.deepcopy(FILAS)
        caso("31 · una fila con el extracto publicado", base, "trae campos que el registro no lleva",
             filas=con_extracto)

        # 30 y 32 · avisos, vía comprobar_fuentes.js
        grafica = '\n                <ChartFrame id="g1" caption="Una gráfica" />'
        caso("30 · una gráfica sin fuente", sin(base, "<p>Cierre de la prueba.</p>", "<p>Cierre de la prueba.</p>" + grafica),
             "figura sin fuente", en="avisos", node=True)
        caso("30 · la misma gráfica con fuente propia",
             sin(base, "<p>Cierre de la prueba.</p>",
                 "<p>Cierre de la prueba.</p>" + grafica.replace(" />", " fuente={{ propia: true }} />")),
             "!figura sin fuente", en="avisos", node=True)
        caso("32 · una norma sin cita", sin(base, "<p>Cierre de la prueba.</p>",
                                            "<p>Cierre de la prueba. El RFC 9110 define la semántica.</p>"),
             "entidad o norma sin cita", en="avisos", node=True)
        caso("32 · la misma norma con su cita en el párrafo",
             sin(base, 'loc="sección 2"/>.', 'loc="sección 2"/>; el RFC 9110 también.'),
             "!entidad o norma sin cita", en="avisos", node=True)

        fallos = omitidas = 0
        for nombre, texto, espera, en, entradas, filas, csl_extra, node in casos:
            if node and sin_node:
                print(f"{AMAR}OMITIDA{FIN} {nombre} {GRIS}(sin Node o Babel){FIN}")
                omitidas += 1
                continue
            if nombre == "31 · una fila con el extracto publicado":
                # `texto_de_registro` no sabe escribir campos de más: se añade a mano.
                problemas, avisos = banco.correr(texto, entradas, filas, csl_extra)
                reg = fuentes.ruta_registro("01", banco.fuentes)
                reg.write_text(reg.read_text(encoding="utf-8")
                               + '  extracto: "el pasaje de la obra ajena"\n', encoding="utf-8")
                fnt = vf.Fuentes(banco.fuentes)
                problemas, avisos = vf.verificar(banco.capitulo, fnt)
            else:
                problemas, avisos = banco.correr(texto, entradas, filas, csl_extra)
            if espera is None:
                ok = not problemas and not avisos
                motivo = "; ".join(problemas + avisos)
            else:
                negada = espera.startswith("!")
                buscado = espera.lstrip("!")
                donde = problemas if en == "problemas" else avisos
                hay = any(buscado in x for x in donde)
                ok = (not hay) if negada else hay
                # Una mutación que solo debe avisar no puede, además, fallar.
                if en == "avisos" and problemas:
                    ok = False
                motivo = "; ".join(problemas + avisos) or "(nada)"
            if ok:
                print(f"{VERDE}PASA   {FIN} {nombre}")
            else:
                fallos += 1
                print(f"{ROJO}FALLA  {FIN} {nombre}\n         esperaba «{espera}» en {en}; obtuvo: {motivo[:600]}")
        print()
        total = len(casos) - omitidas
        if fallos:
            print(f"{ROJO}{fallos} de {total} pruebas fallan.{FIN}")
            return 1
        print(f"{VERDE}Las {total} pruebas pasan{FIN}"
              + (f" {AMAR}({omitidas} omitidas){FIN}" if omitidas else "") + ".")
        return 0
    finally:
        banco.limpiar()


if __name__ == "__main__":
    sys.exit(main())
