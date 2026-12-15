#!/usr/bin/env python3
"""
Que la cabecera de los bloques de código quepa a 375 px.

La cabecera de `CodeBlock` (`.lp-code-header`) pone en una fila el título y
uno o dos botones («Copiar» y, si el bloque es largo, «Mostrar»). LP-CORE la
escribió sin `flex-wrap` y sin `min-width: 0` en el título, así que a 375 px
la fila no se parte: con un título largo los botones quedan fuera de la
pantalla, recortados por el `overflow: hidden` del marco. Medido el
2026-12-14: 6 botones fuera en `main` (capítulos 9, 10 y 12) y 14 en los
capítulos reescritos de la PR #14, donde un título de 675 px
(`migraciones/versions/7dfe91e534bd_tablas_del_capitulo_9.py …`) era el peor.

Hacen falta las dos mitades:

  · `flex-wrap: wrap` en la cabecera, para que los botones bajen a otra fila.
    Es lo que hizo LPF en su `lp-base.html` (commit 867437d, 2026-11-15).
  · `min-width: 0` y `overflow-wrap: anywhere` en el título. LPF no lo
    necesita porque sus títulos son cortos; aquí son rutas de archivo sin un
    solo espacio, y con sólo `flex-wrap` el título se sigue saliendo de la
    pantalla él solo (501 px en el capítulo 9 de la PR #14).

Se aplica en dos sitios con la misma función, `parchear`:

  · `montar.py` la llama sobre la plantilla recién leída, para que ningún
    remontaje —con el `LP_BASE` que sea— vuelva a traer la cabecera rígida.
  · Este guion la aplica en el sitio a los archivos ya montados. Remontar no
    sirve para eso: el `lp-base.html` vivo arrastra cientos de líneas de
    LP-CORE, y los capítulos 2 y 6 no se reproducen con ninguna versión.

Es idempotente: lo que ya está no se vuelve a poner (la plantilla viva de
LPF ya trae `flex-wrap`). Si una regla no aparece exactamente una vez, falla
y no escribe nada: es la señal de que LP-CORE la cambió.

Uso:
    python3 scripts/migracion/parche_cabecera_codigo.py [archivo.html ...]

Sin argumentos parchea los capítulos `N_*.html` y los talleres de la raíz.
"""

import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]

# (selector, [(propiedad, valor, comentario)]): se añade cada declaración
# que falte detrás de la primera línea de la regla si es `display: flex;`, y
# si no, detrás de la llave. La de la cabecera copia letra por letra la línea
# de LPF —también su «320 px»—, para que remontar con la plantilla viva no la
# vea como un cambio.
REGLAS = [
    (".lp-code-header", [
        ("flex-wrap", "wrap",
         "a 320 px el título y los dos botones no caben en una fila"),
    ]),
    (".lp-code-title", [
        ("min-width", "0",
         "sin esto el título no encoge por debajo de su palabra más larga"),
        ("overflow-wrap", "anywhere",
         "las rutas de archivo no tienen espacios donde partirse"),
    ]),
]


class ReglaNoEncontrada(Exception):
    pass


def parchear(texto: str) -> tuple[str, list[str]]:
    """Devuelve el texto con las declaraciones que faltaban y la lista de las añadidas."""
    anadidas = []
    for selector, decls in REGLAS:
        patron = re.compile(r"(?m)^(?P<sangria>[ \t]*)" + re.escape(selector)
                            + r" \{\n(?P<cuerpo>.*?)^(?P=sangria)\}", re.S)
        halladas = list(patron.finditer(texto))
        if len(halladas) != 1:
            raise ReglaNoEncontrada(
                f"la regla `{selector} {{` aparece {len(halladas)} veces y se esperaba una")
        m = halladas[0]
        cuerpo = m.group("cuerpo")
        sangria_decl = re.match(r"[ \t]*", cuerpo).group(0) or m.group("sangria") + "    "
        nuevas = ""
        for prop, valor, nota in decls:
            if re.search(r"(?m)^\s*" + re.escape(prop) + r"\s*:", cuerpo):
                continue
            nuevas += f"{sangria_decl}{prop}: {valor};   /* {nota} */\n"
            anadidas.append(f"{selector} {{ {prop}: {valor} }}")
        if nuevas:
            pos = m.start("cuerpo")
            primera = re.match(r"[ \t]*display:\s*flex;[^\n]*\n", cuerpo)
            if primera:
                pos += primera.end()
            texto = texto[:pos] + nuevas + texto[pos:]
    return texto, anadidas


def por_defecto() -> list[Path]:
    capitulos = sorted(RAIZ.glob("[0-9]*_*.html"), key=lambda p: int(p.name.split("_")[0]))
    return capitulos + sorted(RAIZ.glob("Taller_*.html"))


def main(argv: list[str]) -> int:
    archivos = [Path(a) for a in argv] or por_defecto()
    errores = 0
    for f in archivos:
        texto = f.read_text(encoding="utf-8")
        try:
            nuevo, anadidas = parchear(texto)
        except ReglaNoEncontrada as e:
            print(f"ERROR {f.name}: {e}. No se escribe.", file=sys.stderr)
            errores += 1
            continue
        if anadidas:
            f.write_text(nuevo, encoding="utf-8")
            print(f"{f.name}: {len(anadidas)} declaraciones añadidas")
        else:
            print(f"{f.name}: ya estaba")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
