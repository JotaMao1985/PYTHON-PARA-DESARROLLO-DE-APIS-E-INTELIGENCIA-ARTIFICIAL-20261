/* ============================================================
   CAPÍTULO 7 — secciones propias, reescritas a mano (2026-12-08)

   Salen del plan PLAN_TAREA_CAPITULO_07_CONTENIDO.md (C7-A a C7-J, aprobado
   por el docente el 2026-12-08) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (fastapi 0.165.2, starlette 1.10.0, pydantic 2.14.4, numpy 2.5.5) el
      2026-12-08, sobre trm-api (etiqueta cap-07) y las tres muestras
      congeladas de datos.gov.co, sin red.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/07.yaml.
    · Lo que el capítulo 4 ya enseña (laxo y estricto, before y after,
      model_validator, allow_inf_nan, el prefijo, la anatomía del 422) no se
      repite: un recuadro remite a él (C7-B).
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const CODIGO_DEMO_REVISION = `import json
import comun  # trm-api cap-07, sin red
import servicio
from fastapi.testclient import TestClient
from app import app
from fuentes import FuenteMuestra

c = TestClient(app)

servicio.fuente = FuenteMuestra(comun.HISTORIA)
r = c.get("/trm/revision", params={"desde": "1991-01-01", "hasta": "2026-12-31"})
print("La historia completa:", r.json())

# Noviembre, con un «3.235» escrito sin coma en la fila del 10 de noviembre
filas = json.loads(comun.NOVIEMBRE.read_text(encoding="utf-8"))
filas[5]["valor"] = "3.235"
(comun.AQUI / "noviembre_3235.json").write_text(json.dumps(filas), encoding="utf-8")
servicio.fuente = FuenteMuestra(comun.AQUI / "noviembre_3235.json")
noviembre = {"desde": "2026-11-01", "hasta": "2026-11-30"}
print("GET /trm:", c.get("/trm", params=noviembre).status_code)
for s in c.get("/trm/revision", params=noviembre).json()["sospechosas"]:
    print(f'  {s["anterior"]["valor"]:>8} ({s["anterior"]["desde"]}) -> {s["observacion"]["valor"]:>8} ({s["observacion"]["desde"]}): log-rendimiento {s["log_rendimiento"]}')`;

const SALIDA_DEMO_REVISION = `La historia completa: {'n_observaciones': 8401, 'umbral': 0.1, 'sospechosas': [], 'huecos': []}
GET /trm: 200
   3237.83 (2026-11-07) ->    3.235 (2026-11-10): log-rendimiento -6.9086
     3.235 (2026-11-10) ->  3297.07 (2026-11-11): log-rendimiento 6.9268`;

const CODIGO_SERIE_REVISION = `class SerieTRM:
    ...

    def huecos(self) -> list[tuple[ObservacionTRM, ObservacionTRM]]:
        """Parejas seguidas cuyas vigencias no se tocan (capítulo 7): la segunda no empieza el día siguiente."""
        o = self._observaciones
        return [(a, b) for a, b in zip(o, o[1:]) if (b.desde - a.hasta).days != 1]

    def saltos(self, umbral: float) -> list[tuple[ObservacionTRM, ObservacionTRM, float]]:
        """Observaciones cuyo log-rendimiento frente a la anterior pasa del umbral, en valor absoluto (capítulo 7)."""
        o = self._observaciones
        pares = [(a, b, math.log(b.valor / a.valor)) for a, b in zip(o, o[1:])]
        return [(a, b, r) for a, b, r in pares if abs(r) > umbral]`;

const CODIGO_MODELOS_REVISION = `class Sospechosa(BaseModel):
    """Una observación que salta demasiado frente a la anterior (capítulo 7). Se marca; no se rechaza."""

    observacion: ObservacionTRM
    anterior: ObservacionTRM
    log_rendimiento: float


class RevisionTRM(BaseModel):
    """Lo que la revisión encontró en un rango: los saltos sospechosos y los huecos."""

    n_observaciones: int
    umbral: float = Field(description="El salto máximo admitido, como log-rendimiento entre observaciones seguidas.")
    sospechosas: list[Sospechosa]
    huecos: list[Hueco]`;

const CODIGO_RUTA_REVISION = `@router.get("/revision", responses=RECHAZOS)
def trm_revision(rango: Annotated[RangoFechas, Query()]) -> RevisionTRM:
    """Revisa el rango sin rechazar nada: los saltos que pasan del umbral y los huecos entre vigencias.

    Al recoger datos, lo raro se marca para que alguien lo mire; rechazarlo sesgaría lo que se calcule después.
    """
    serie = servicio.serie_o_502(rango.desde, rango.hasta)
    return RevisionTRM(
        n_observaciones=len(serie),
        umbral=servicio.UMBRAL_SALTO,
        sospechosas=[Sospechosa(observacion=b, anterior=a, log_rendimiento=round(r, 4))
                     for a, b, r in serie.saltos(servicio.UMBRAL_SALTO)],
        huecos=[Hueco(vence=a.hasta, sigue=b.desde) for a, b in serie.huecos()],
    )`;

const CODIGO_SESGO = `import comun  # trm-api cap-07, sin red
import numpy as np
from datetime import date
from fuentes import FuenteMuestra, construir_serie

serie = construir_serie(FuenteMuestra(comun.ENERO_A_NOVIEMBRE), date(2026, 1, 1), date(2026, 11, 30))
r = np.array(serie.rendimientos())
trm = list(serie)[-1].valor
print("Se conservan            n   VaR al 95 % (COP)")
for nombre, tope in [("todos", None), ("|r| <= 2 %", 2), ("|r| <= 1,5 %", 1.5), ("|r| <= 1 %", 1)]:
    x = r if tope is None else r[np.abs(r) <= tope / 100]
    var = -float(np.quantile(x, 0.05)) * 120000 * trm
    print(f"{nombre:<20} {len(x):>5}   {var:>16,.2f}")`;

const SALIDA_SESGO = `Se conservan            n   VaR al 95 % (COP)
todos                  213       5,787,846.92
|r| <= 2 %             207       5,459,391.35
|r| <= 1,5 %           197       4,457,136.09
|r| <= 1 %             168       3,469,667.17`;

const CODIGO_FIGURA = `import json, math
from collections import defaultdict
import comun
from datetime import date
from fuentes import FuenteMuestra, construir_serie

obs = list(construir_serie(FuenteMuestra(comun.HISTORIA), date(1991, 1, 1), date(2026, 12, 31)))
mayor = defaultdict(float)
todos = []
for a, b in zip(obs, obs[1:]):
    r = math.log(b.valor / a.valor)
    todos.append((abs(r), b.desde))
    mes = b.desde.strftime("%Y-%m")
    mayor[mes] = max(mayor[mes], abs(r))
meses = sorted(mayor)
(comun.AQUI / "figura.json").write_text(json.dumps({"mes": meses, "r": [round(100 * mayor[m], 2) for m in meses]}), encoding="utf-8")
print(len(obs), "observaciones,", len(todos), "rendimientos,", len(meses), "meses")
print("mayor salto:", max(todos))
for u in (0.03, 0.05, 0.10):
    print(f"saltos de más de {u:.0%}:", sum(r > u for r, _ in todos))`;

const SALIDA_FIGURA = `8401 observaciones, 8400 rendimientos, 421 meses
mayor salto: (0.05930667430644488, datetime.date(2020, 3, 10))
saltos de más de 3%: 32
saltos de más de 5%: 5
saltos de más de 10%: 0`;

const SALTOS = {"mes": ["1991-12", "1992-01", "1992-02", "1992-03", "1992-04", "1992-05", "1992-06", "1992-07", "1992-08", "1992-09", "1992-10", "1992-11", "1992-12", "1993-01", "1993-02", "1993-03", "1993-04", "1993-05", "1993-06", "1993-07", "1993-08", "1993-09", "1993-10", "1993-11", "1993-12", "1994-01", "1994-02", "1994-03", "1994-04", "1994-05", "1994-06", "1994-07", "1994-08", "1994-09", "1994-10", "1994-11", "1994-12", "1995-01", "1995-02", "1995-03", "1995-04", "1995-05", "1995-06", "1995-07", "1995-08", "1995-09", "1995-10", "1995-11", "1995-12", "1996-01", "1996-02", "1996-03", "1996-04", "1996-05", "1996-06", "1996-07", "1996-08", "1996-09", "1996-10", "1996-11", "1996-12", "1997-01", "1997-02", "1997-03", "1997-04", "1997-05", "1997-06", "1997-07", "1997-08", "1997-09", "1997-10", "1997-11", "1997-12", "1998-01", "1998-02", "1998-03", "1998-04", "1998-05", "1998-06", "1998-07", "1998-08", "1998-09", "1998-10", "1998-11", "1998-12", "1999-01", "1999-02", "1999-03", "1999-04", "1999-05", "1999-06", "1999-07", "1999-08", "1999-09", "1999-10", "1999-11", "1999-12", "2000-01", "2000-02", "2000-03", "2000-04", "2000-05", "2000-06", "2000-07", "2000-08", "2000-09", "2000-10", "2000-11", "2000-12", "2001-01", "2001-02", "2001-03", "2001-04", "2001-05", "2001-06", "2001-07", "2001-08", "2001-09", "2001-10", "2001-11", "2001-12", "2002-01", "2002-02", "2002-03", "2002-04", "2002-05", "2002-06", "2002-07", "2002-08", "2002-09", "2002-10", "2002-11", "2002-12", "2003-01", "2003-02", "2003-03", "2003-04", "2003-05", "2003-06", "2003-07", "2003-08", "2003-09", "2003-10", "2003-11", "2003-12", "2004-01", "2004-02", "2004-03", "2004-04", "2004-05", "2004-06", "2004-07", "2004-08", "2004-09", "2004-10", "2004-11", "2004-12", "2005-01", "2005-02", "2005-03", "2005-04", "2005-05", "2005-06", "2005-07", "2005-08", "2005-09", "2005-10", "2005-11", "2005-12", "2006-01", "2006-02", "2006-03", "2006-04", "2006-05", "2006-06", "2006-07", "2006-08", "2006-09", "2006-10", "2006-11", "2006-12", "2007-01", "2007-02", "2007-03", "2007-04", "2007-05", "2007-06", "2007-07", "2007-08", "2007-09", "2007-10", "2007-11", "2007-12", "2008-01", "2008-02", "2008-03", "2008-04", "2008-05", "2008-06", "2008-07", "2008-08", "2008-09", "2008-10", "2008-11", "2008-12", "2009-01", "2009-02", "2009-03", "2009-04", "2009-05", "2009-06", "2009-07", "2009-08", "2009-09", "2009-10", "2009-11", "2009-12", "2010-01", "2010-02", "2010-03", "2010-04", "2010-05", "2010-06", "2010-07", "2010-08", "2010-09", "2010-10", "2010-11", "2010-12", "2011-01", "2011-02", "2011-03", "2011-04", "2011-05", "2011-06", "2011-07", "2011-08", "2011-09", "2011-10", "2011-11", "2011-12", "2012-01", "2012-02", "2012-03", "2012-04", "2012-05", "2012-06", "2012-07", "2012-08", "2012-09", "2012-10", "2012-11", "2012-12", "2013-01", "2013-02", "2013-03", "2013-04", "2013-05", "2013-06", "2013-07", "2013-08", "2013-09", "2013-10", "2013-11", "2013-12", "2014-01", "2014-02", "2014-03", "2014-04", "2014-05", "2014-06", "2014-07", "2014-08", "2014-09", "2014-10", "2014-11", "2014-12", "2015-01", "2015-02", "2015-03", "2015-04", "2015-05", "2015-06", "2015-07", "2015-08", "2015-09", "2015-10", "2015-11", "2015-12", "2016-01", "2016-02", "2016-03", "2016-04", "2016-05", "2016-06", "2016-07", "2016-08", "2016-09", "2016-10", "2016-11", "2016-12", "2017-01", "2017-02", "2017-03", "2017-04", "2017-05", "2017-06", "2017-07", "2017-08", "2017-09", "2017-10", "2017-11", "2017-12", "2018-01", "2018-02", "2018-03", "2018-04", "2018-05", "2018-06", "2018-07", "2018-08", "2018-09", "2018-10", "2018-11", "2018-12", "2019-01", "2019-02", "2019-03", "2019-04", "2019-05", "2019-06", "2019-07", "2019-08", "2019-09", "2019-10", "2019-11", "2019-12", "2020-01", "2020-02", "2020-03", "2020-04", "2020-05", "2020-06", "2020-07", "2020-08", "2020-09", "2020-10", "2020-11", "2020-12", "2021-01", "2021-02", "2021-03", "2021-04", "2021-05", "2021-06", "2021-07", "2021-08", "2021-09", "2021-10", "2021-11", "2021-12", "2022-01", "2022-02", "2022-03", "2022-04", "2022-05", "2022-06", "2022-07", "2022-08", "2022-09", "2022-10", "2022-11", "2022-12", "2023-01", "2023-02", "2023-03", "2023-04", "2023-05", "2023-06", "2023-07", "2023-08", "2023-09", "2023-10", "2023-11", "2023-12", "2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06", "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12", "2025-01", "2025-02", "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"], "r": [2.4, 2.25, 0.58, 0.93, 0.95, 0.51, 1.3, 1.64, 0.63, 1.11, 1.01, 0.88, 1.15, 0.54, 0.55, 0.37, 0.23, 0.26, 0.32, 0.19, 0.16, 0.15, 0.35, 0.64, 0.92, 0.57, 0.3, 0.24, 0.47, 0.22, 0.56, 0.32, 0.23, 0.63, 0.39, 0.36, 0.87, 0.4, 0.41, 0.46, 0.65, 0.42, 0.32, 0.64, 1.74, 1.14, 0.64, 0.36, 0.95, 0.67, 0.44, 0.23, 0.39, 0.35, 0.27, 0.37, 1.19, 0.98, 1.11, 0.74, 0.44, 1.61, 0.96, 0.75, 0.74, 0.73, 0.33, 0.5, 0.81, 2.79, 1.23, 0.43, 0.74, 0.98, 0.52, 0.39, 0.6, 0.5, 0.99, 0.92, 1.12, 5.11, 1.07, 1.23, 1.84, 2.51, 0.93, 0.68, 1.71, 1.25, 1.09, 3.14, 1.49, 1.15, 0.86, 0.97, 0.94, 1.15, 0.92, 0.3, 0.91, 1.42, 1.11, 0.57, 0.41, 0.47, 0.79, 0.75, 0.84, 0.73, 0.36, 0.53, 0.44, 1.46, 0.97, 0.66, 0.4, 0.71, 0.57, 0.38, 0.46, 0.72, 1.15, 0.61, 0.48, 0.91, 0.51, 1.31, 3.09, 0.93, 1.59, 1.1, 1.16, 1.41, 0.69, 0.11, 0.61, 2.05, 0.41, 0.64, 0.49, 0.52, 0.87, 0.46, 0.52, 1.11, 1.28, 0.73, 0.57, 1.21, 0.49, 0.73, 0.9, 1.33, 1.0, 0.7, 2.76, 2.15, 0.65, 1.02, 0.76, 0.36, 0.7, 0.58, 0.6, 0.69, 0.38, 0.11, 0.39, 0.47, 0.25, 0.47, 1.32, 2.02, 1.37, 2.07, 1.15, 0.91, 0.76, 0.96, 0.67, 0.85, 0.57, 1.62, 1.03, 1.44, 1.72, 2.34, 3.64, 3.31, 1.6, 1.34, 1.02, 1.98, 1.3, 1.99, 0.76, 1.03, 4.8, 5.19, 1.85, 5.62, 4.17, 2.33, 2.25, 1.92, 1.77, 3.0, 3.34, 2.3, 2.76, 2.94, 1.86, 1.88, 2.95, 2.27, 1.17, 1.42, 1.12, 1.36, 0.94, 2.05, 0.9, 1.0, 1.35, 1.04, 0.56, 1.18, 3.89, 1.32, 0.86, 0.84, 0.93, 0.94, 1.08, 0.61, 1.03, 1.76, 1.48, 1.07, 0.95, 1.44, 0.73, 0.75, 0.77, 1.2, 1.17, 0.82, 0.9, 0.59, 0.76, 0.76, 0.51, 0.65, 0.69, 0.57, 0.68, 1.22, 1.9, 0.78, 0.94, 1.26, 0.76, 0.79, 0.54, 1.22, 0.92, 0.94, 0.74, 0.78, 0.77, 1.03, 0.95, 1.3, 0.84, 1.88, 3.28, 1.81, 1.68, 2.38, 2.11, 2.39, 2.1, 1.77, 3.35, 2.22, 2.12, 2.54, 3.33, 2.61, 1.98, 2.19, 2.83, 2.15, 3.04, 1.91, 2.0, 2.39, 1.96, 2.88, 2.54, 1.71, 0.94, 1.65, 0.99, 1.47, 2.27, 0.82, 1.32, 0.82, 0.8, 0.94, 0.7, 1.45, 1.59, 1.3, 1.49, 2.3, 1.3, 0.84, 1.46, 1.17, 1.26, 1.06, 1.22, 1.37, 1.52, 1.41, 1.1, 1.06, 2.12, 1.04, 2.75, 1.1, 1.08, 1.69, 0.91, 0.96, 1.88, 5.93, 1.93, 1.93, 1.93, 1.72, 1.58, 1.73, 1.22, 2.49, 1.48, 1.61, 1.31, 1.25, 1.57, 2.03, 1.84, 1.69, 1.62, 0.87, 0.83, 1.55, 1.36, 2.52, 1.01, 2.39, 2.91, 1.52, 3.53, 2.81, 2.3, 1.58, 2.29, 2.5, 0.94, 2.1, 2.26, 2.08, 2.21, 1.4, 1.45, 1.94, 2.76, 2.6, 3.59, 2.5, 1.61, 1.9, 1.21, 0.92, 1.37, 1.05, 2.07, 1.12, 1.78, 1.69, 1.24, 1.96, 0.98, 1.36, 1.47, 1.49, 3.43, 1.09, 1.26, 1.45, 1.38, 1.01, 1.8, 1.79, 1.9, 1.46, 1.28, 1.35, 1.18, 1.91, 3.26, 2.33, 2.71, 1.98, 1.97, 3.72, 1.4]};

const CODIGO_METODO = `# Un tipo con nombre (capítulo 7): la misma regla y la misma descripción en la consulta y en la respuesta.
Nivel = Annotated[float, Field(gt=0.5, lt=1, description="Nivel de confianza del VaR: mayor que 0,5 y menor que 1.")]


class Metodo(BaseModel):
    """Cómo se calculó el VaR (capítulo 7)."""

    nombre: Literal["historico"] = "historico"
    nivel: Nivel
    n_rendimientos: int

    @model_validator(mode="after")
    def cola_con_datos(self) -> "Metodo":
        # El cuantil 1 - nivel necesita al menos un rendimiento en la cola: n (1 - nivel) >= 1.
        minimo = math.ceil(round(1 / (1 - self.nivel), 9))
        if self.n_rendimientos < minimo:
            raise PydanticCustomError(
                "pocas_observaciones",
                "con {n} rendimientos ninguno queda en la cola del {cola}: un VaR al {nivel} necesita al menos {minimo}",
                {"n": self.n_rendimientos, "nivel": f"{self.nivel:.0%}", "cola": f"{1 - self.nivel:.0%}", "minimo": minimo},
            )
        return self`;

const CODIGO_ERROR_PROPIO = `import comun  # trm-api cap-07
from pydantic import ValidationError
from pydantic_core import PydanticCustomError
from modelos import Metodo

try:
    Metodo(nivel=0.95, n_rendimientos=16)
except ValidationError as e:
    [error] = e.errors()
    print("type:", error["type"])
    print("msg: ", error["msg"])
    print("ctx: ", error["ctx"])

# La trampa: el mensaje solo sustituye {nombre}; el formato :.0% no se aplica
print(PydanticCustomError("prueba", "cola del {cola:.0%}", {"cola": 0.05}).message())
print(PydanticCustomError("prueba", "cola del {cola}", {"cola": f"{0.05:.0%}"}).message())`;

const SALIDA_ERROR_PROPIO = `type: pocas_observaciones
msg:  con 16 rendimientos ninguno queda en la cola del 5%: un VaR al 95% necesita al menos 20
ctx:  {'n': 16, 'nivel': '95%', 'cola': '5%', 'minimo': 20}
cola del {cola:.0%}
cola del 5%`;

const CODIGO_ORDEN = `from typing import Annotated
from pydantic import AfterValidator, BaseModel, BeforeValidator, field_validator


def avisa(nombre):
    def validador(v):
        print("corre", nombre, "con", repr(v))
        return v
    return validador


class Prueba(BaseModel):
    valor: Annotated[float,
                     BeforeValidator(avisa("before 1")), BeforeValidator(avisa("before 2")),
                     AfterValidator(avisa("after 1")), AfterValidator(avisa("after 2"))]

    @field_validator("valor", mode="after")
    @classmethod
    def decorado(cls, v):
        print("corre el decorado (after) con", repr(v))
        return v


Prueba(valor="3235.59")`;

const SALIDA_ORDEN = `corre before 2 con '3235.59'
corre before 1 con '3235.59'
corre after 1 con 3235.59
corre after 2 con 3235.59
corre el decorado (after) con 3235.59`;

const CODIGO_500 = `from typing import Annotated
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
from pydantic import BaseModel, BeforeValidator, Field, field_validator


def sin_coma(v):
    return v.replace(",", ".")  # supone que v es texto


class Posicion(BaseModel):
    monto_usd: Annotated[float, Field(gt=0)]
    tasa: Annotated[float, BeforeValidator(sin_coma)] = 1.0

    @field_validator("monto_usd")
    @classmethod
    def tope(cls, v: float) -> float:
        if v > 1e6:
            raise ValueError("demasiado grande")
        return v


def armar(con_manejador_ingenuo: bool) -> TestClient:
    app = FastAPI()

    @app.post("/posiciones")
    def crear(p: Posicion) -> Posicion:
        return p

    if con_manejador_ingenuo:
        @app.exception_handler(RequestValidationError)
        async def ingenuo(request: Request, exc: RequestValidationError) -> JSONResponse:
            return JSONResponse(status_code=422, content={"errores": exc.errors()})

    return TestClient(app, raise_server_exceptions=False)


JSON = {"Content-Type": "application/json"}
c = armar(con_manejador_ingenuo=False)
print("Con el manejador por defecto")
print("  tasa=4 (un número donde el before espera texto):", c.post("/posiciones", json={"monto_usd": 100, "tasa": 4}).status_code)
print("  monto_usd=NaN en el cuerpo:", c.post("/posiciones", content=b'{"monto_usd": NaN}', headers=JSON).status_code)
print("  monto_usd=2e6:", c.post("/posiciones", json={"monto_usd": 2e6}).status_code)

c = armar(con_manejador_ingenuo=True)
print("Con un manejador que devuelve exc.errors() sin codificar")
print("  monto_usd=0 (greater_than):", c.post("/posiciones", json={"monto_usd": 0}).status_code)
print("  monto_usd=2e6 (un ValueError: ctx trae la excepción):", c.post("/posiciones", json={"monto_usd": 2e6}).status_code)`;

const SALIDA_500 = `Con el manejador por defecto
  tasa=4 (un número donde el before espera texto): 500
  monto_usd=NaN en el cuerpo: 500
  monto_usd=2e6: 422
Con un manejador que devuelve exc.errors() sin codificar
  monto_usd=0 (greater_than): 422
  monto_usd=2e6 (un ValueError: ctx trae la excepción): 500`;

const CODIGO_TIPOS = `import comun  # trm-api cap-07
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import app
from modelos import Metodo

esquema = TestClient(app).get("/openapi.json").json()
[nivel] = [p for p in esquema["paths"]["/exposiciones/{exposicion_id}/var"]["get"]["parameters"] if p["name"] == "nivel"]
print("El parámetro nivel en /openapi.json:", nivel)
print("Metodo en /openapi.json:", esquema["components"]["schemas"]["Metodo"]["properties"]["nombre"])

try:
    Metodo(nombre="parametrico", nivel=0.95, n_rendimientos=213)
except ValidationError as e:
    print(e.errors()[0]["type"], "|", e.errors()[0]["msg"])`;

const SALIDA_TIPOS = `El parámetro nivel en /openapi.json: {'name': 'nivel', 'in': 'query', 'required': False, 'schema': {'type': 'number', 'exclusiveMaximum': 1, 'exclusiveMinimum': 0.5, 'description': 'Nivel de confianza del VaR: mayor que 0,5 y menor que 1.', 'default': 0.95, 'title': 'Nivel'}, 'description': 'Nivel de confianza del VaR: mayor que 0,5 y menor que 1.'}
Metodo en /openapi.json: {'type': 'string', 'const': 'historico', 'title': 'Nombre', 'default': 'historico'}
literal_error | Input should be 'historico'`;

const CODIGO_REGEX = `from typing import Annotated
from pydantic import BaseModel, Field, ValidationError


class ConD(BaseModel):
    codigo: Annotated[str, Field(pattern=r"^\\d{6}$")]


class ConClase(BaseModel):
    codigo: Annotated[str, Field(pattern=r"^[0-9]{6}$")]


for texto in ["110111", "١١٠١١١"]:  # el segundo, con dígitos arábigo-índicos
    for modelo in (ConD, ConClase):
        try:
            modelo(codigo=texto)
            print(f"{texto!r} con {modelo.__name__}: pasa")
        except ValidationError as e:
            print(f"{texto!r} con {modelo.__name__}: {e.errors()[0]['type']}")
print(int("١١٠١١١"))`;

const SALIDA_REGEX = `'110111' con ConD: pasa
'110111' con ConClase: pasa
'١١٠١١١' con ConD: pasa
'١١٠١١١' con ConClase: string_pattern_mismatch
110111`;

const CODIGO_MINIMO = `import math

print("nivel  1/(1 - nivel)        ceil   ceil(round(…, 9))   mínimo · (1 - nivel) >= 1")
for nivel in (0.90, 0.95, 0.99):
    exacto = 1 / (1 - nivel)
    minimo = math.ceil(round(exacto, 9))
    print(f"{nivel:<6} {exacto!r:<20} {math.ceil(exacto):<6} {minimo:<19} {minimo * (1 - nivel) >= 1}")`;

const SALIDA_MINIMO = `nivel  1/(1 - nivel)        ceil   ceil(round(…, 9))   mínimo · (1 - nivel) >= 1
0.9    10.000000000000002   11     10                  False
0.95   19.999999999999982   20     20                  True
0.99   99.99999999999991    100    100                 True`;

const CODIGO_MUESTRA = `class Hueco(BaseModel):
    """Dos observaciones seguidas cuyas vigencias no se tocan: faltan los días de en medio."""

    vence: date
    sigue: date


class Muestra(BaseModel):
    """Las observaciones con que se calculó el VaR (capítulo 7)."""

    desde: date
    hasta: date
    n_observaciones: int
    dias_por_rendimiento: dict[int, int] = Field(
        description="Cuántos rendimientos cubren 1, 2, 3… días: los que cruzan un fin de semana o un festivo cubren más de uno.")
    huecos: list[Hueco] = []

    @model_validator(mode="after")
    def sin_huecos(self) -> "Muestra":
        if self.huecos:
            h = self.huecos[0]
            raise PydanticCustomError(
                "hueco_en_la_serie",
                "faltan observaciones entre la que vence el {vence} y la que empieza el {sigue}: "
                "el rendimiento que las une no cubre los días que el resto",
                {"vence": h.vence.isoformat(), "sigue": h.sigue.isoformat(), "huecos": len(self.huecos)},
            )
        return self`;

const CODIGO_REGLAS = `import json
import comun  # trm-api cap-07, sin red
import servicio
from fastapi.testclient import TestClient
from app import app
from fuentes import FuenteMuestra

c = TestClient(app)
c.post("/exposiciones", json={"nombre": "exportación de café", "monto_usd": 120000})
noviembre = {"desde": "2026-11-01", "hasta": "2026-11-30"}

for nivel in (0.95, 0.90):
    r = c.get("/exposiciones/1/var", params={**noviembre, "nivel": nivel})
    print(f"Noviembre al {nivel:.0%}:", r.status_code)
    print("  ", r.json()["rechazos"] if r.status_code == 422 else {k: r.json()[k] for k in ("metodo", "var_cop")})

# La misma muestra sin la fila del 10 de noviembre
filas = json.loads(comun.NOVIEMBRE.read_text(encoding="utf-8"))
del filas[5]
(comun.AQUI / "noviembre_sin_10.json").write_text(json.dumps(filas), encoding="utf-8")
servicio.fuente = FuenteMuestra(comun.AQUI / "noviembre_sin_10.json")
r = c.get("/exposiciones/1/var", params=noviembre)
print("Sin la fila del 10 de noviembre, al 95 %:", r.status_code)
for rechazo in r.json()["rechazos"]:
    print("  ", rechazo)`;

const SALIDA_REGLAS = `Noviembre al 95%: 422
   [{'campo': 'metodo', 'valor': {'nivel': 0.95, 'n_rendimientos': 16}, 'regla': 'pocas_observaciones', 'motivo': 'con 16 rendimientos ninguno queda en la cola del 5%: un VaR al 95% necesita al menos 20', 'contexto': {'n': 16, 'nivel': '95%', 'cola': '5%', 'minimo': 20}}]
Noviembre al 90%: 200
   {'metodo': {'nombre': 'historico', 'nivel': 0.9, 'n_rendimientos': 16}, 'var_cop': 1386704.03}
Sin la fila del 10 de noviembre, al 95 %: 422
   {'campo': 'muestra', 'valor': {'desde': '2026-10-31', 'hasta': '2026-11-30', 'n_observaciones': 16, 'dias_por_rendimiento': {'1': 9, '2': 2, '3': 2, '4': 2}, 'huecos': [{'vence': '2026-11-09', 'sigue': '2026-11-11'}]}, 'regla': 'hueco_en_la_serie', 'motivo': 'faltan observaciones entre la que vence el 2026-11-09 y la que empieza el 2026-11-11: el rendimiento que las une no cubre los días que el resto', 'contexto': {'vence': '2026-11-09', 'sigue': '2026-11-11', 'huecos': 1}}
   {'campo': 'metodo', 'valor': {'nivel': 0.95, 'n_rendimientos': 15}, 'regla': 'pocas_observaciones', 'motivo': 'con 15 rendimientos ninguno queda en la cola del 5%: un VaR al 95% necesita al menos 20', 'contexto': {'n': 15, 'nivel': '95%', 'cola': '5%', 'minimo': 20}}`;

const CODIGO_RUTA_VAR = `class _Calculo(BaseModel):
    """Las dos reglas que solo se pueden comprobar con los datos, validadas juntas: así llegan los dos errores."""

    muestra: Muestra
    metodo: Metodo


@router.get("/{exposicion_id}/var", responses=NO_EXISTE | FALLA_FUENTE | RECHAZOS)
def var_historico(
    exposicion_id: int,
    rango: Annotated[RangoFechas, Query()],
    nivel: Annotated[Nivel, Query()] = 0.95,
) -> RespuestaVaR:
    """VaR histórico de la exposición, en pesos.

    Es la pérdida que solo una fracción 1 - nivel de los rendimientos del rango habría superado, aplicada al
    monto en dólares y a la última TRM del rango. Responde 422 si la serie tiene huecos o si no tiene
    rendimientos suficientes para el nivel pedido.
    """
    exposicion = _buscar(exposicion_id)
    serie = servicio.serie_o_502(rango.desde, rango.hasta)
    observaciones = list(serie)
    try:
        calculo = _Calculo.model_validate({
            "muestra": {
                "desde": observaciones[0].desde if observaciones else rango.desde,
                "hasta": observaciones[-1].hasta if observaciones else rango.hasta,
                "n_observaciones": len(observaciones),
                "dias_por_rendimiento": serie.dias_por_rendimiento(),
                "huecos": [Hueco(vence=a.hasta, sigue=b.desde) for a, b in serie.huecos()],
            },
            "metodo": {"nivel": nivel, "n_rendimientos": max(len(observaciones) - 1, 0)},
        })
    except ValidationError as e:
        # Dentro de la ruta un ValidationError sería un 500: se relanza como lo que es, un 422.
        raise RequestValidationError(e.errors(include_url=False))
    cuantil = float(np.quantile(serie.rendimientos(), 1 - nivel))  # interpolación lineal, el método por omisión de NumPy
    trm = observaciones[-1]
    return RespuestaVaR(
        exposicion=exposicion,
        muestra=calculo.muestra,
        metodo=calculo.metodo,
        trm_cierre=trm,
        var_cop=round(-cuantil * exposicion.monto_usd * trm.valor, 2),
    )`;

const CODIGO_RELANZAR = `import comun  # trm-api cap-07
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.testclient import TestClient
from pydantic import ValidationError
from modelos import Metodo

app = FastAPI()


@app.get("/sin-relanzar")
def sin_relanzar(n: int) -> Metodo:
    return Metodo(nivel=0.95, n_rendimientos=n)  # el ValidationError sale de la ruta tal cual


@app.get("/relanzado")
def relanzado(n: int) -> Metodo:
    try:
        return Metodo(nivel=0.95, n_rendimientos=n)
    except ValidationError as e:
        raise RequestValidationError(e.errors(include_url=False))


c = TestClient(app, raise_server_exceptions=False)
print("sin relanzar:", c.get("/sin-relanzar", params={"n": 16}).status_code)
r = c.get("/relanzado", params={"n": 16})
print("relanzado:   ", r.status_code, r.json()["detail"][0]["type"])`;

const SALIDA_RELANZAR = `sin relanzar: 500
relanzado:    422 pocas_observaciones`;

const CODIGO_EQUIVALENCIA = `import json
from datetime import date
import comun  # trm-api cap-07, sin red
from fuentes import FuenteMuestra, construir_serie


def huecos_a(o):  # trm-api: la siguiente vigencia empieza el día después de que vence la anterior
    return [(a.hasta, b.desde) for a, b in zip(o, o[1:]) if (b.desde - a.hasta).days != 1]


def huecos_b(o):  # más de cinco días entre una observación y la siguiente
    return [(a.desde, b.desde) for a, b in zip(o, o[1:]) if (b.desde - a.desde).days > 5]


filas = json.loads(comun.NOVIEMBRE.read_text(encoding="utf-8"))
del filas[5]
(comun.AQUI / "noviembre_sin_10.json").write_text(json.dumps(filas), encoding="utf-8")
for nombre, ruta in [("noviembre", comun.NOVIEMBRE), ("noviembre sin el 10", comun.AQUI / "noviembre_sin_10.json"),
                     ("enero a noviembre", comun.ENERO_A_NOVIEMBRE)]:
    o = list(construir_serie(FuenteMuestra(ruta), date(2026, 1, 1), date(2026, 11, 30)))
    print(f"{nombre:<20} A: {[(str(x), str(y)) for x, y in huecos_a(o)]}  B: {[(str(x), str(y)) for x, y in huecos_b(o)]}")`;

const SALIDA_EQUIVALENCIA = `noviembre            A: []  B: []
noviembre sin el 10  A: [('2026-11-09', '2026-11-11')]  B: []
enero a noviembre    A: []  B: []`;

const CODIGO_HORIZONTE = `from datetime import date
import comun  # trm-api cap-07, sin red
from fuentes import FuenteMuestra, construir_serie

serie = construir_serie(FuenteMuestra(comun.ENERO_A_NOVIEMBRE), date(2026, 1, 1), date(2026, 11, 30))
print("Días que cubre cada rendimiento:", serie.dias_por_rendimiento())
DIA = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
print("Los que cubren 4 o 5 días empiezan en:")
for a in list(serie)[:-1]:
    dias = (a.hasta - a.desde).days + 1
    if dias >= 4:
        print(f"  {DIA[a.desde.weekday()]} {a.desde} ({dias} días, hasta el {DIA[a.hasta.weekday()]} {a.hasta})")`;

const SALIDA_HORIZONTE = `Días que cubre cada rendimiento: {1: 163, 2: 2, 3: 28, 4: 19, 5: 1}
Los que cubren 4 o 5 días empiezan en:
  sábado 2026-01-10 (4 días, hasta el martes 2026-01-13)
  sábado 2026-01-17 (4 días, hasta el martes 2026-01-20)
  sábado 2026-02-14 (4 días, hasta el martes 2026-02-17)
  sábado 2026-03-21 (4 días, hasta el martes 2026-03-24)
  jueves 2026-04-02 (5 días, hasta el lunes 2026-04-06)
  viernes 2026-05-01 (4 días, hasta el lunes 2026-05-04)
  sábado 2026-05-16 (4 días, hasta el martes 2026-05-19)
  sábado 2026-05-23 (4 días, hasta el martes 2026-05-26)
  sábado 2026-06-06 (4 días, hasta el martes 2026-06-09)
  sábado 2026-06-13 (4 días, hasta el martes 2026-06-16)
  viernes 2026-06-19 (4 días, hasta el lunes 2026-06-22)
  sábado 2026-06-27 (4 días, hasta el martes 2026-06-30)
  sábado 2026-07-11 (4 días, hasta el martes 2026-07-14)
  sábado 2026-07-18 (4 días, hasta el martes 2026-07-21)
  viernes 2026-08-07 (4 días, hasta el lunes 2026-08-10)
  sábado 2026-08-15 (4 días, hasta el martes 2026-08-18)
  sábado 2026-09-05 (4 días, hasta el martes 2026-09-08)
  sábado 2026-10-10 (4 días, hasta el martes 2026-10-13)
  sábado 2026-10-31 (4 días, hasta el martes 2026-11-03)
  sábado 2026-11-14 (4 días, hasta el martes 2026-11-17)`;

const CODIGO_RESPUESTA = `class RespuestaVaR(BaseModel):
    """El VaR histórico de una exposición, con lo que hace falta para leerlo (capítulo 7)."""

    exposicion: Exposicion
    muestra: Muestra
    metodo: Metodo
    trm_cierre: ObservacionTRM = Field(description="La última observación del rango: con ella se pasa la pérdida a pesos.")
    var_cop: float = Field(description="La pérdida, en pesos, que solo una fracción 1 - nivel de los rendimientos habría superado.")`;

const CODIGO_ANIDADA = `import json
import comun  # trm-api cap-07, sin red
import servicio
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app import app
from fuentes import FuenteMuestra
from modelos import RespuestaVaR

servicio.fuente = FuenteMuestra(comun.ENERO_A_NOVIEMBRE)
c = TestClient(app)
c.post("/exposiciones", json={"nombre": "exportación de café", "monto_usd": 120000})
r = c.get("/exposiciones/1/var", params={"desde": "2026-01-01", "hasta": "2026-11-30"})
cuerpo = r.json()
print(r.status_code, json.dumps(cuerpo, indent=2, ensure_ascii=False))

# Un error dos niveles adentro: el loc dice el camino completo, y RespuestaVaR no se construye
cuerpo["muestra"]["huecos"] = [{"vence": "2026-11-09", "sigue": "el martes"}]
try:
    RespuestaVaR.model_validate(cuerpo)
except ValidationError as e:
    for error in e.errors():
        print(error["loc"], error["type"])`;

const SALIDA_ANIDADA = `200 {
  "exposicion": {
    "nombre": "exportación de café",
    "monto_usd": 120000.0,
    "id": 1
  },
  "muestra": {
    "desde": "2025-12-31",
    "hasta": "2026-11-30",
    "n_observaciones": 214,
    "dias_por_rendimiento": {
      "1": 163,
      "2": 2,
      "3": 28,
      "4": 19,
      "5": 1
    },
    "huecos": []
  },
  "metodo": {
    "nombre": "historico",
    "nivel": 0.95,
    "n_rendimientos": 213
  },
  "trm_cierre": {
    "valor": 3498.46,
    "desde": "2026-11-28",
    "hasta": "2026-11-30"
  },
  "var_cop": 5787846.92
}
('muestra', 'huecos', 0, 'sigue') date_from_datetime_parsing`;

const CODIGO_RESPUESTA_INVALIDA = `import comun  # trm-api cap-07
from fastapi import FastAPI
from fastapi.testclient import TestClient
from modelos import Metodo

app = FastAPI()


@app.get("/metodo")
def metodo() -> Metodo:
    return {"nombre": "historico", "nivel": 0.95}  # falta n_rendimientos


c = TestClient(app, raise_server_exceptions=False)
r = c.get("/metodo")
print(r.status_code, r.text)

from fastapi.exceptions import ResponseValidationError
try:
    TestClient(app).get("/metodo")
except ResponseValidationError as e:
    print(type(e).__name__, [(x["loc"], x["type"]) for x in e.errors()])`;

const SALIDA_RESPUESTA_INVALIDA = `500 Internal Server Error
ResponseValidationError [(('response', 'n_rendimientos'), 'missing')]`;

const CODIGO_MODELOS_RECHAZO = `class Rechazo(BaseModel):
    """Un motivo de rechazo, en el cuerpo de un 422 (capítulo 7)."""

    campo: str = Field(description="Dónde está el problema, con la ruta completa: «query.nivel», «body.monto_usd», «metodo».")
    valor: Any = Field(description="Lo que llegó.")
    regla: str = Field(description="El tipo de error: «greater_than», «pocas_observaciones»…")
    motivo: str
    contexto: dict[str, Any] | None = None


class Rechazos(BaseModel):
    """El cuerpo de todo 422 de trm-api."""

    rechazos: list[Rechazo]`;

const CODIGO_MANEJADOR = `def _a_json(valor: Any) -> Any:
    """NaN e infinito no son JSON: se devuelven como texto. Sin esto, un NaN en el cuerpo termina en 500."""
    if isinstance(valor, float) and not math.isfinite(valor):
        return str(valor)
    if isinstance(valor, dict):
        return {k: _a_json(v) for k, v in valor.items()}
    if isinstance(valor, (list, tuple)):
        return [_a_json(v) for v in valor]
    return jsonable_encoder(valor)


@app.exception_handler(RequestValidationError)
async def rechazo_explicado(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Todo 422 sale con el mismo cuerpo: campo, valor, regla y motivo (capítulo 7)."""
    rechazos = [
        Rechazo(
            campo=".".join(str(parte) for parte in e["loc"]),
            valor=_a_json(e.get("input")),
            regla=e["type"],
            motivo=e["msg"],
            # el contexto de un ValueError trae la excepción misma, que no es un dato: se deja fuera
            contexto=_a_json({k: v for k, v in e.get("ctx", {}).items() if k != "error"}) or None,
        )
        for e in exc.errors()
    ]
    bitacora.warning("%s %s: %d rechazo(s) %s", request.method, request.url.path, len(rechazos),
                     sorted({r.regla for r in rechazos}))
    return JSONResponse(status_code=422, content=Rechazos(rechazos=rechazos).model_dump(mode="json"))`;

const CODIGO_SERVICIO_RECHAZOS = `# El cuerpo de todo 422 (capítulo 7): lo arma el manejador de app.py, y así aparece en /docs.
RECHAZOS: Respuestas = {422: {"model": Rechazos, "description": "Lo que no pasó la validación, con su motivo"}}


# El salto máximo que la revisión admite entre dos observaciones seguidas, como log-rendimiento (capítulo 7).
# Referencia: en las 8401 observaciones de 1991-12-02 a 2026-12-08 (tests/datos/trm_historia.json) el mayor
# salto fue 0,0593, el 2020-03-10. Un umbral redondo por encima no marca nada de esa historia.
UMBRAL_SALTO = 0.10


def rechazar(campo: tuple[str | int, ...], valor: object, regla: str, motivo: str, **contexto: object) -> None:
    """Un 422 con el mismo formato que los de Pydantic, para una regla que solo se puede comprobar con los datos."""
    raise RequestValidationError([{"loc": campo, "input": valor, "type": regla, "msg": motivo, "ctx": contexto}])`;

const CODIGO_RECHAZOS = `import logging
import sys
import comun  # trm-api cap-07, sin red
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app import app, rechazo_explicado
from fastapi.exceptions import RequestValidationError
from modelos import ExposicionNueva
from routers import exposiciones

malo = {"nombre": "", "monto_usd": 0}

# El mismo router, en una aplicación sin el manejador propio
por_defecto = FastAPI()
por_defecto.include_router(exposiciones.router)
r = TestClient(por_defecto).post("/exposiciones", json=malo)
print("Por defecto:", r.status_code, r.json())

logging.getLogger("trm_api.rechazos").disabled = False
logging.basicConfig(format="bitácora | %(message)s", level=logging.WARNING, stream=sys.stdout)
r = TestClient(app).post("/exposiciones", json=malo)
print("Propio:", r.status_code, r.json())

ref = lambda a: a.openapi()["paths"]["/exposiciones"]["post"]["responses"]["422"]["content"]["application/json"]["schema"]
print("/openapi.json, trm-api:     ", ref(app))
print("/openapi.json, por defecto: ", ref(por_defecto))

# Con el manejador, pero sin declarar el 422 en responses=
sin_declarar = FastAPI()
sin_declarar.add_exception_handler(RequestValidationError, rechazo_explicado)


@sin_declarar.post("/exposiciones")
def crear(e: ExposicionNueva) -> ExposicionNueva:
    return e


print("/openapi.json, sin declarar:", ref(sin_declarar))
print("cuerpo, sin declarar:      ", list(TestClient(sin_declarar).post("/exposiciones", json=malo).json()))`;

const SALIDA_RECHAZOS = `Por defecto: 422 {'detail': [{'type': 'string_too_short', 'loc': ['body', 'nombre'], 'msg': 'String should have at least 1 character', 'input': '', 'ctx': {'min_length': 1}}, {'type': 'greater_than', 'loc': ['body', 'monto_usd'], 'msg': 'Input should be greater than 0', 'input': 0, 'ctx': {'gt': 0.0}}]}
bitácora | POST /exposiciones: 2 rechazo(s) ['greater_than', 'string_too_short']
Propio: 422 {'rechazos': [{'campo': 'body.nombre', 'valor': '', 'regla': 'string_too_short', 'motivo': 'String should have at least 1 character', 'contexto': {'min_length': 1}}, {'campo': 'body.monto_usd', 'valor': 0, 'regla': 'greater_than', 'motivo': 'Input should be greater than 0', 'contexto': {'gt': 0.0}}]}
/openapi.json, trm-api:      {'$ref': '#/components/schemas/Rechazos'}
/openapi.json, por defecto:  {'$ref': '#/components/schemas/Rechazos'}
/openapi.json, sin declarar: {'$ref': '#/components/schemas/HTTPValidationError'}
bitácora | POST /exposiciones: 2 rechazo(s) ['greater_than', 'string_too_short']
cuerpo, sin declarar:       ['rechazos']`;

/* ------------------------------------------------------------ Figuras */

/* El mayor salto de cada mes, 1991–2026 (datos_figura.py), con el umbral. */
const SaltosHistoricos = () => {
    usePlotly('chart-m7-saltos',
        () => [{
            type: 'bar', x: SALTOS.mes, y: SALTOS.r, name: 'el mayor salto del mes',
            marker: { color: '#3D008D' },
            hovertemplate: '%{x|%b %Y}: %{y:.2f} %<extra></extra>',
        }],
        () => ({
            xaxis: { title: { text: 'Mes' }, automargin: true },
            yaxis: { title: { text: '|log-rendimiento| (%)' }, range: [0, 12], automargin: true },
            shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 10, y1: 10, line: { color: '#ED1E79', width: 2, dash: 'dash' } }],
            annotations: [
                { xref: 'paper', x: 0.01, y: 10, yanchor: 'bottom', xanchor: 'left', showarrow: false, text: 'umbral de la revisión: 10 %', font: { color: '#ED1E79', size: 11 } },
                { x: '2020-03', y: 5.93, text: '5,93 %, 10 de marzo de 2020', showarrow: true, arrowhead: 2, ax: -40, ay: -40, font: { size: 11 } },
            ],
            showlegend: false,
            font: { family: 'Montserrat, Helvetica Neue, Arial, sans-serif', size: 12, color: '#1E293B' },
            margin: { l: 60, r: 20, t: 20, b: 60 },
            paper_bgcolor: 'rgba(0,0,0,0)',
            plot_bgcolor: 'rgba(0,0,0,0)'
        }), []);
    return (
        <ChartFrame
            id="chart-m7-saltos"
            height="chart-h-320"
            descripcion="Barras con el mayor salto de la TRM de cada mes, de diciembre de 1991 a diciembre de 2026, como valor absoluto del log-rendimiento entre dos observaciones seguidas. Casi todas las barras están por debajo del 3 %; la más alta, 5,93 %, es la del 10 de marzo de 2020. Una línea punteada marca el umbral de la revisión, 10 %, que ninguna barra alcanza. El «3.235» sin coma daría un log-rendimiento de −6,91, 691 en la escala del eje, que queda fuera de la gráfica: la TRM caería un 99,9 %."
            fuente={<Fuente propia>a partir de la ejecución de <code>datos_figura.py</code> sobre la historia completa de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa />, consultada el 2026-12-08</Fuente>}
            caption="Figura 1. Rango lógico y rango estadístico. Cualquier TRM positiva pasa el rango lógico; el estadístico compara el salto con 35 años de historia. El «3.235» sin coma da un log-rendimiento de −6,91 (la TRM cae un 99,9 %): más de cien veces el mayor salto registrado, y no cabe en la gráfica." />
    );
};

/* RespuestaVaR como árbol, con el loc del error de demo_anidada.py. */
const ArbolRespuesta = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 680 300" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="Árbol de RespuestaVaR. La raíz tiene cinco campos: exposicion, de tipo Exposicion; muestra, de tipo Muestra; metodo, de tipo Metodo; trm_cierre, de tipo ObservacionTRM; y var_cop, un float. Muestra tiene desde, hasta, n_observaciones, dias_por_rendimiento y huecos, una lista de Hueco con vence y sigue. El camino muestra, huecos, 0, sigue está resaltado: es el loc del error de un sigue que no es una fecha.">
            <defs>
                <marker id="flecha-m7" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#6b7280" />
                </marker>
            </defs>
            <rect x="260" y="10" width="160" height="32" rx="8" fill="#EDE9FE" stroke="#3D008D" />
            <text x="340" y="31" fontSize="12" textAnchor="middle" fontFamily="monospace" fontWeight="700">RespuestaVaR</text>
            {[
                ['exposicion', 'Exposicion', 20],
                ['muestra', 'Muestra', 150],
                ['metodo', 'Metodo', 280],
                ['trm_cierre', 'ObservacionTRM', 410],
                ['var_cop', 'float', 560],
            ].map(([campo, tipo, x]) => (
                <g key={campo}>
                    <line x1="340" y1="42" x2={x + 55} y2="88" stroke={campo === 'muestra' ? '#ED1E79' : '#6b7280'} strokeWidth={campo === 'muestra' ? 2.5 : 1.5} markerEnd="url(#flecha-m7)" />
                    <rect x={x} y="90" width="110" height="40" rx="7" fill={campo === 'muestra' ? '#FCE7F3' : '#F3F4F6'} stroke={campo === 'muestra' ? '#ED1E79' : '#9CA3AF'} />
                    <text x={x + 55} y="107" fontSize="11" textAnchor="middle" fontFamily="monospace">{campo}</text>
                    <text x={x + 55} y="122" fontSize="10" textAnchor="middle" fill="#6b7280">{tipo}</text>
                </g>
            ))}
            <text x="75" y="151" fontSize="10.5" textAnchor="middle" fill="#6b7280">nombre, monto_usd, id</text>
            <text x="335" y="151" fontSize="10.5" textAnchor="middle" fill="#6b7280">nombre, nivel,</text>
            <text x="335" y="164" fontSize="10.5" textAnchor="middle" fill="#6b7280">n_rendimientos</text>
            <text x="465" y="151" fontSize="10.5" textAnchor="middle" fill="#6b7280">valor, desde, hasta</text>
            <text x="178" y="151" fontSize="10.5" fill="#6b7280">desde, hasta,</text>
            <text x="178" y="164" fontSize="10.5" fill="#6b7280">n_observaciones,</text>
            <text x="178" y="177" fontSize="10.5" fill="#6b7280">dias_por_rendimiento</text>
            <line x1="160" y1="130" x2="160" y2="188" stroke="#ED1E79" strokeWidth="2.5" markerEnd="url(#flecha-m7)" />
            <rect x="150" y="190" width="110" height="30" rx="7" fill="#FCE7F3" stroke="#ED1E79" />
            <text x="205" y="210" fontSize="11" textAnchor="middle" fontFamily="monospace">huecos</text>
            <line x1="160" y1="220" x2="160" y2="238" stroke="#ED1E79" strokeWidth="2.5" markerEnd="url(#flecha-m7)" />
            <rect x="150" y="240" width="110" height="26" rx="7" fill="#FCE7F3" stroke="#ED1E79" />
            <text x="205" y="257" fontSize="11" textAnchor="middle" fontFamily="monospace">[0] Hueco</text>
            <line x1="260" y1="253" x2="298" y2="253" stroke="#ED1E79" strokeWidth="2.5" markerEnd="url(#flecha-m7)" />
            <rect x="300" y="240" width="200" height="26" rx="7" fill="#FFFFFF" stroke="#ED1E79" strokeDasharray="4 3" />
            <text x="400" y="257" fontSize="11" textAnchor="middle" fontFamily="monospace">sigue = "el martes"</text>
            <text x="20" y="292" fontSize="11" fill="#B91C1C" fontFamily="monospace">loc = ('muestra', 'huecos', 0, 'sigue')   type = date_from_datetime_parsing</text>
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. <code>RespuestaVaR</code> y los cuatro modelos que anida. El <code>loc</code> de un error es el camino desde la raíz hasta el campo que falló; aquí, el <code>sigue</code> del primer hueco.</figcaption>
        <Fuente propia>a partir de <code>src/modelos.py</code> (<code>trm-api</code>, <code>cap-07</code>) y de la ejecución de <code>demo_anidada.py</code></Fuente>
    </figure>
);

/* El mismo POST malo con el 422 por defecto y con el de trm-api (demo_rechazos.py). */
const DosFormatos = () => (
    <figure className="my-8">
        <div className="overflow-x-auto">
            {/* fuente-ok: es la figura 3; su <Fuente> va al pie, después del figcaption */}
            <table className="text-sm" style={{ minWidth: 560 }}>
                <thead><tr><th></th><th>Por defecto</th><th>Con <code>rechazo_explicado</code></th></tr></thead>
                <tbody>
                    <tr><td>La lista</td><td><code>detail</code></td><td><code>rechazos</code></td></tr>
                    <tr><td>Dónde</td><td><code>"loc": ["body", "monto_usd"]</code></td><td><code>"campo": "body.monto_usd"</code></td></tr>
                    <tr><td>Qué llegó</td><td><code>"input": 0</code></td><td><code>"valor": 0</code></td></tr>
                    <tr><td>Qué regla</td><td><code>"type": "greater_than"</code></td><td><code>"regla": "greater_than"</code></td></tr>
                    <tr><td>Por qué</td><td><code>"msg": "Input should be greater than 0"</code></td><td><code>"motivo": "Input should be greater than 0"</code></td></tr>
                    <tr><td>Con qué datos</td><td><code>"ctx": {'{'}"gt": 0.0{'}'}</code></td><td><code>"contexto": {'{'}"gt": 0.0{'}'}</code></td></tr>
                    <tr><td>Un NaN en el cuerpo</td><td>500</td><td>422, con <code>"valor": "nan"</code></td></tr>
                    <tr><td>En <code>/openapi.json</code></td><td><code>HTTPValidationError</code>, si no se declara otra cosa</td><td><code>Rechazos</code>, porque las rutas lo declaran en <code>responses=</code></td></tr>
                </tbody>
            </table>
        </div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. El mismo error en dos formatos: <code>POST /exposiciones</code> con <code>monto_usd</code> igual a 0. La información es la misma; cambian los nombres, el <code>loc</code> pasa a texto, y el NaN deja de tumbar el servicio.</figcaption>
        <Fuente propia>a partir de la ejecución de <code>demo_rechazos.py</code> y de <code>tests/test_validacion.py</code> (<code>trm-api</code>, <code>cap-07</code>)</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Dieciséis rendimientos alcanzan para un VaR al 95 %?">
            <p>La semana pasada, <code>trm-api</code> calculó el VaR de noviembre al 99 % con 16 rendimientos, y la última pregunta del capítulo 6 mostró que esa cifra es casi el peor día por el monto. El servicio respondió 200 y un número, con la misma cara de seguridad que si hubiera usado cinco años de datos.</p>
            <p>Esta semana el servicio aprende a decir que no, y a explicar por qué: con 16 rendimientos ninguno queda en la cola del 5 %, y un VaR al 95 % necesita al menos 20. Y aprende a desconfiar de un dato que pasa todas las reglas que ya tiene: el «3.235» escrito sin coma del capítulo 4, que entra como 3,235 pesos porque es positivo.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 7 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-07</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>Rango lógico y rango estadístico (sección 2)</li>
                        <li>Validadores de campo que explican el rechazo; tipos para datos estadísticos (sección 3)</li>
                        <li>Modelos anidados (sección 5) y el manejo del error 422 (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Una revisión que marca lo que está fuera del rango estadístico (sección 2) y reglas que dependen de los datos y justifican el rechazo (sección 4)</li>
                        <li>El reto: las reglas del VaR y el 422 propio en <code>trm-api</code> (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>Rangos lógicos y descripciones de campo en los esquemas de tu proyecto (sección 7)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 7)</Fuente>

        <Box type="info" label="Lo que ya viste en la semana 4">
            <p className="mb-0">El modo laxo y el estricto, los validadores before y after con su traza, <code>model_validator</code> para reglas de dos campos, <code>allow_inf_nan</code>, el prefijo «Value error, » y la anatomía del 422 con <code>json_invalid</code> están en el capítulo 4 (secciones 3, 5 y 7). Aquí no se repiten: este capítulo empieza donde aquel termina.</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 6: las dos reglas del VaR, la respuesta anidada y el 422 propio en <code>trm-api</code>, con sus pruebas. Y el <strong>trabajo autónomo</strong> de la sección 7, sobre tu proyecto. <code>trm-api</code> en <code>cap-07</code> no agrega dependencias, pero sí una muestra: la historia completa de la TRM, en <code>tests/datos/trm_historia.json</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Rango lógico y rango estadístico */

const RangoSection = () => (
    <div className="prose-lp">
        <h3>El «3.235» que el capítulo 4 dejó pasar</h3>
        <p>En el capítulo 4, el validador <code>numero_colombiano</code> aprendió a leer «3.235,59». Pero un «3.235» escrito sin coma no tiene nada que convertir: entra como el número 3,235, que es positivo, finito y mayor que cero. Pasa todas las reglas de <code>ObservacionTRM</code>. Este guion lo mete en la fila del 10 de noviembre y le pregunta al servicio:</p>
        <CodeBlock title="demo_revision.py" lang="python" code={CODIGO_DEMO_REVISION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DEMO_REVISION} />) }]} />
        <p><code>GET /trm</code> responde 200: para el modelo, 3,235 es una TRM tan válida como 3 235. La ruta nueva, <code>/trm/revision</code>, sí lo ve, y lo ve dos veces: el salto de entrada, de 3 237,83 a 3,235, y el de salida, de 3,235 a 3 297,07. Un dato malo en medio de una serie produce dos rendimientos absurdos, no uno.</p>

        <h3>Dos clases de rango</h3>
        <ul>
            <li><strong>Rango lógico:</strong> lo imposible. Una TRM de cero o negativa, un nivel de confianza de 1,2. No depende de ningún dato: se escribe con <code>Field(gt=0)</code> o <code>Field(lt=1)</code>, y lo que lo viola se rechaza siempre.</li>
            <li><strong>Rango estadístico:</strong> lo improbable frente a una referencia. Una TRM de 3,235 no es imposible en abstracto; es improbable porque ayer fue 3 237,83. Para decir «improbable» hace falta una referencia, y la regla vale lo que valga esa referencia.</li>
        </ul>
        <p>La referencia de <code>trm-api</code> es la historia completa de la TRM en datos.gov.co <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' />, consultada el 2026-12-08 y guardada sin cambios en <code>tests/datos/trm_historia.json</code>: 8401 observaciones, de diciembre de 1991 a diciembre de 2026. En esos 35 años, el mayor salto entre dos observaciones seguidas fue un log-rendimiento de 0,0593 (5,93 %), el 10 de marzo de 2020. El del «3.235» es −6,91: en valor absoluto, unas 116 veces el mayor salto de la historia.</p>

        <SaltosHistoricos />
        <Accordion items={[{ titulo: 'Cómo se armó la figura (datos_figura.py)', contenido: (<><CodeBlock title="datos_figura.py" lang="python" code={CODIGO_FIGURA} /><CodeBlock lang="text" code={SALIDA_FIGURA} /></>) }]} />

        <p>Con esa referencia, el umbral de la revisión es 0,10: un número redondo por encima del mayor salto, que no marca nada de la historia y marca cualquier error de escala, como un punto de miles leído como decimal. Queda escrito en <code>servicio.py</code>, con su referencia al lado:</p>
        <CodeBlock title="src/servicio.py (lo nuevo en cap-07)" lang="python" code={CODIGO_SERVICIO_RECHAZOS} />
        <p>La revisión vive en la serie, que ya sabía calcular rendimientos desde la semana 3:</p>
        <CodeBlock title="src/serie.py (lo nuevo en cap-07)" lang="python" code={CODIGO_SERIE_REVISION} />
        <CodeBlock title="src/modelos.py (la revisión)" lang="python" code={CODIGO_MODELOS_REVISION} />
        <CodeBlock title="src/routers/trm.py (la ruta nueva)" lang="python" code={CODIGO_RUTA_REVISION} />

        <h3>Al recoger se marca; al servir se rechaza</h3>
        <p>¿Por qué <code>/trm/revision</code> marca y no rechaza? Porque al recoger datos no sabes si lo raro es un error o un día raro de verdad, y tirarlo cambia lo que calcules después. Este guion hace la cuenta con la muestra de enero a noviembre: tira los rendimientos «grandes» y recalcula el VaR al 95 % de la exportación de 120 000 USD.</p>
        <CodeBlock title="demo_sesgo.py" lang="python" code={CODIGO_SESGO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SESGO} />) }]} />
        <p>Con todos los rendimientos, el VaR es 5 787 846,92 pesos. Si se tiran los de más del 1 %, que son días reales de 2026, cae a 3 469 667,17: un 40 % menos. El VaR mide justamente la cola, y la cola son los días grandes; una regla que los rechaza al recoger hace que el riesgo parezca menor de lo que es.</p>
        <p>Al servir, en cambio, el servicio sí rechaza: un <code>nivel</code> de 1,2 o un VaR que no tiene datos para calcularse no deben responder con un número. Esa es la sección 4.</p>

        <Emparejamiento
            titulo="Cada caso con su política"
            enunciado="Relaciona cada situación de trm-api en cap-07 con lo que hace el servicio."
            lang="text"
            etiquetaIzq="La situación"
            etiquetaDer="Lo que hace trm-api"
            izquierda={[
                'Un «3.235» en la fila del 10 de noviembre',
                'El salto de 5,93 % del 10 de marzo de 2020',
                'nivel=1.2 en la consulta del VaR',
                'Un VaR al 95 % con 16 rendimientos',
                'POST con monto_usd igual a cero',
                'datos.gov.co no responde',
            ]}
            derecha={[
                '422 con regla greater_than',
                '502',
                'Se acepta y queda marcada en /trm/revision',
                '422 con regla less_than',
                'Se acepta sin marca: está bajo el umbral',
                '422 con regla pocas_observaciones',
            ]}
            solucion={[2, 4, 3, 5, 0, 1]}
        />
    </div>
);

/* ------------------------------------------------------------ 3. Validadores que explican el rechazo */

const ValidadoresSection = () => (
    <div className="prose-lp">
        <h3>Un error con nombre propio</h3>
        <p>Dentro de un validador, un error se puede lanzar de tres formas: <code>ValueError</code>, la más común; <code>AssertionError</code>, que se lanza con la sentencia <code>assert</code>, y esa sentencia Python la salta si corre con <code>-O</code>; y <code>PydanticCustomError</code>, más larga de escribir pero más flexible <Cita k='pydantic-doc-validators' loc='«Raising validation errors»' />. En el capítulo 4 usaste la primera, que sale con el tipo <code>value_error</code> y el prefijo «Value error, ». Para una regla del dominio conviene la tercera, porque le pone nombre al error. Así se escribe la regla del VaR de esta semana:</p>
        <CodeBlock title="src/modelos.py (Nivel y Metodo)" lang="python" code={CODIGO_METODO} />
        <p><code>PydanticCustomError</code> recibe tres cosas: el tipo, que es el nombre de la regla; una plantilla del mensaje, con los datos entre llaves; y el contexto, un diccionario con esos datos. Cada error de Pydantic trae esos mismos campos: <code>type</code>, un identificador para programas; <code>msg</code>, el mensaje ya armado, para personas; <code>ctx</code>, opcional, con los valores que hacen falta para armar el mensaje; y además <code>loc</code>, <code>input</code> y <code>url</code> <Cita k='pydantic-doc-error-handling' loc='introducción, tabla de ErrorDetails' />:</p>
        <CodeBlock title="demo_error_propio.py" lang="python" code={CODIGO_ERROR_PROPIO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ERROR_PROPIO} />) }]} />
        <p>Las dos últimas líneas muestran una trampa: la plantilla solo sustituye <code>{'{nombre}'}</code>, y un formato como <code>{'{cola:.0%}'}</code> sale tal cual. Por eso <code>Metodo</code> pone en el contexto las cifras ya formateadas («5%», «95%»). El cliente recibe la regla, el motivo y los números con que se puede razonar: 16 rendimientos, un mínimo de 20.</p>

        <h3>El orden de varios validadores</h3>
        <p>Un campo puede tener varios validadores. Con el patrón <code>Annotated</code>, los before y los wrap corren de derecha a izquierda, y luego los after de izquierda a derecha. Un validador con decorador se convierte en su equivalente anotado y se agrega al final, después de lo que el campo ya tenía, así que sigue la misma regla <Cita k='pydantic-doc-validators' loc='«Ordering of validators»' />:</p>
        <CodeBlock title="demo_orden.py" lang="python" code={CODIGO_ORDEN} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ORDEN} />) }]} />

        <TablaTraza
            titulo="Traza: ¿qué validador corre en cada paso?"
            enunciado={<>Completa la columna <strong>Validador</strong> para <code>Prueba(valor="3235.59")</code>, sin mirar la salida de arriba.</>}
            codigo={CODIGO_ORDEN}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'recibe', titulo: 'Qué recibe' },
                { clave: 'validador', titulo: 'Validador' },
            ]}
            ocultas={['validador']}
            filas={[
                { paso: 1, recibe: "'3235.59' (texto)", validador: 'before 2' },
                { paso: 2, recibe: "'3235.59' (texto)", validador: 'before 1' },
                { paso: 3, recibe: "'3235.59' (texto)", validador: 'float, la conversión de Pydantic' },
                { paso: 4, recibe: '3235.59 (float)', validador: 'after 1' },
                { paso: 5, recibe: '3235.59 (float)', validador: 'after 2' },
                { paso: 6, recibe: '3235.59 (float)', validador: 'decorado' },
            ]}
            pista="Los before van de derecha a izquierda; los after, de izquierda a derecha; el decorado se agrega al final."
        />

        <h3>Tres caminos al 500</h3>
        <p>Un validador mal escrito no siempre da un 422. Lo que se espera de él es que lance un <code>ValueError</code> o un <code>AssertionError</code>; Pydantic los atrapa y los junta en el <code>ValidationError</code> final <Cita k='pydantic-doc-error-handling' loc='introducción, «Note»' />. Cualquier otra excepción sigue de largo. Este guion arma una aplicación pequeña y la provoca de tres maneras:</p>
        <CodeBlock title="demo_500.py" lang="python" code={CODIGO_500} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_500} />) }]} />
        <ol>
            <li><strong>Un <code>TypeError</code> dentro de un before.</strong> <code>sin_coma</code> supone que recibe texto; con un 4, <code>v.replace</code> no existe. No es un error de validación: es un error del programa, y sale como 500. Un before tiene que revisar el tipo de lo que recibe, como hace <code>numero_colombiano</code> con <code>isinstance</code>.</li>
            <li><strong>Un NaN en el cuerpo.</strong> El estándar de JSON no admite NaN ni infinito como números <Cita k='bray2017json' loc='§6' />, pero el módulo <code>json</code> de Python, por defecto, los acepta y los escribe como si fueran válidos <Cita k='python-doc-json' loc='«Infinite and NaN Number Values»' />, y así el NaN llega al modelo. <code>gt=0</code> lo rechaza, como viste en el capítulo 4, y el manejador por defecto intenta devolverlo en el campo <code>input</code> del 422. La respuesta de FastAPI, en cambio, no acepta escribir un NaN, y termina en 500.</li>
            <li><strong>Un manejador que devuelve <code>exc.errors()</code> tal cual.</strong> El error de un <code>ValueError</code> trae la excepción misma en <code>ctx</code>, y una excepción no es JSON. El ejemplo de la documentación de FastAPI pasa los errores por <code>jsonable_encoder</code> antes de responder <Cita k='fastapi-doc-errors' loc='«Use the RequestValidationError body»' />; el manejador de <code>trm-api</code> (sección 6) además deja fuera la excepción y escribe el NaN como texto.</li>
        </ol>

        <h3>Tipos para datos estadísticos</h3>
        <p>El syllabus pide «tipos complejos y anotaciones para datos estadísticos». En <code>trm-api</code> son tres, y los tres están en el trozo de <code>modelos.py</code> de arriba:</p>
        <ul>
            <li><strong><code>Literal["historico"]</code></strong> dice que el campo vale exactamente eso <Cita k='python-doc-typing314' loc='typing.Literal' />. El día que el servicio calcule también un VaR paramétrico, el tipo pasa a <code>Literal["historico", "parametrico"]</code>, y el esquema lo publica.</li>
            <li><strong>Un tipo con nombre:</strong> <code>Nivel = Annotated[float, Field(gt=0.5, lt=1, …)]</code>. El patrón <code>Annotated</code> sirve para hacer tipos reutilizables <Cita k='pydantic-doc-types' loc='«Using the annotated pattern»' />: el mismo <code>Nivel</code> valida el parámetro de la consulta y el campo de <code>Metodo</code>, y la regla no puede quedar distinta en los dos sitios.</li>
            <li><strong><code>description</code></strong> es uno de los parámetros de <code>Field</code> que solo cambian el esquema JSON <Cita k='pydantic-doc-fields' loc='«Customizing JSON Schema»' />, y del esquema llega a <code>/docs</code>.</li>
        </ul>
        <CodeBlock title="demo_tipos.py" lang="python" code={CODIGO_TIPOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_TIPOS} />) }]} />
        <p>El límite y la descripción de <code>Nivel</code> llegaron al parámetro de la consulta sin escribirlos dos veces, y <code>Literal</code> quedó como <code>const</code> en el esquema.</p>

        <Box type="tip" label="¿\d o [0-9]?">
            <p>Para un código de seis dígitos, <code>pattern=r"^\d{'{6}'}$"</code> parece lo obvio. Pero Pydantic valida los patrones, por defecto, con el motor <code>rust-regex</code>, que usa la biblioteca <code>regex</code> de Rust <Cita k='pydantic-doc-config' loc='regex_engine' />, y en ella <code>\d</code> reconoce cualquier dígito decimal de Unicode (<code>\p{'{Nd}'}</code>), no solo del 0 al 9 <Cita k='rust-regex-doc' loc='«Unicode» y «Perl character classes (Unicode friendly)»' />:</p>
            <CodeBlock title="demo_regex.py" lang="python" code={CODIGO_REGEX} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_REGEX} />) }]} />
            <p className="mb-0">El texto con dígitos arábigo-índicos pasa con <code>\d</code>, y hasta <code>int()</code> lo convierte. Si la regla es «seis dígitos del 0 al 9», escribe <code>[0-9]</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 4. Reglas que dependen de los datos */

const ReglasSection = () => (
    <div className="prose-lp">
        <h3>¿Cuántos rendimientos hacen falta?</h3>
        <p>El VaR histórico es el cuantil empírico de orden {'\\(1 - \\alpha\\)'} de los rendimientos (capítulo 6). La cola de la que sale tiene, en promedio, {'\\(n\\,(1-\\alpha)\\)'} rendimientos: con los 16 de noviembre y un nivel de 0,95, son 0,8. Con menos de uno, «el 5 % peor» de la muestra es menos que un día y ningún dato lo representa: se reporta el peor día, o una mezcla del peor con el siguiente, según el método. La regla de <code>trm-api</code> pide que la cola tenga al menos un rendimiento:</p>
        <Eq>{'$$n\\,(1-\\alpha) \\ge 1 \\quad\\Longleftrightarrow\\quad n \\ge \\frac{1}{1-\\alpha}$$'}</Eq>
        <p>Al 90 % hacen falta 10 rendimientos; al 95 %, 20; al 99 %, 100. Es un mínimo, no una garantía, y no quita la interpolación. <code>numpy.quantile</code> interpola, por omisión, en la posición {'\\((n-1)(1-\\alpha)\\)'} de los rendimientos ordenados: con 20 rendimientos al 95 % es la posición 0,95, así que el VaR sale en un 95 % del segundo peor día y en un 5 % del peor (comprobado con NumPy 2.5.5). Con 19 sería la posición 0,90: casi lo mismo. Lo que cambia al llegar a 20 es que la cola ya tiene, en promedio, un día que la represente; el VaR sigue descansando en uno o dos días.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>En <code>cap-06</code>, el VaR de noviembre al 95 % respondía 200 con 5 229 287,13 pesos. Noviembre tiene 17 observaciones. Antes de abrir la salida de abajo: ¿qué responde <code>cap-07</code> al 95 % y al 90 %?</>}
            opciones={[
                { texto: '200 al 95 % y 200 al 90 %, con dos VaR distintos entre sí', correcta: false },
                { texto: '422 al 95 % y 200 al 90 %: al 90 bastan 10', correcta: true, justificacion: '17 observaciones dan 16 rendimientos. Al 95 % hacen falta 20, y la regla pocas_observaciones responde 422. Al 90 % basta con 10, y el VaR sale: 1 386 704,03 pesos.' },
                { texto: '422 al 95 % y 422 al 90 %: noviembre es una muestra corta', correcta: false },
                { texto: '200 al 95 % y 422 al 90 %: un nivel menor pide más datos', correcta: false },
            ]}
        /></Ejercicio>

        <h3>La regla de los huecos</h3>
        <p>La otra regla del puente del capítulo 6. Cada observación de la TRM rige desde su <code>desde</code> hasta su <code>hasta</code>, y la siguiente empieza al día siguiente. Si dos vigencias seguidas no se tocan, faltan observaciones en medio, y el rendimiento que las une cubre días que nadie vio. En las tres muestras no hay ningún hueco; para provocar uno, el guion quita la fila del 10 de noviembre:</p>
        <CodeBlock title="src/modelos.py (Hueco y Muestra)" lang="python" code={CODIGO_MUESTRA} />
        <CodeBlock title="demo_reglas.py" lang="python" code={CODIGO_REGLAS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_REGLAS} />) }]} />
        <p>Sin la fila del 10, llegan dos rechazos en la misma respuesta: el hueco entre el 9 y el 11, y que 15 rendimientos no alcanzan para el 95 %. Son dos problemas distintos, y el cliente necesita saber de los dos para no corregir uno y tropezar con el otro.</p>

        <h3>Validar dentro de la ruta</h3>
        <p>Estas dos reglas no se pueden comprobar al recibir la petición: dependen de la serie, que la ruta pide a la fuente después de validar los parámetros. Se comprueban dentro de la ruta, con dos modelos que se validan juntos, para que lleguen los dos errores:</p>
        <CodeBlock title="src/routers/exposiciones.py (la ruta del VaR)" lang="python" code={CODIGO_RUTA_VAR} />
        <p>Lo delicado es el <code>except</code>. Cuando una petición trae datos inválidos, FastAPI lanza por dentro un <code>RequestValidationError</code>, y tiene un manejador para él <Cita k='fastapi-doc-errors' loc='«Override request validation exceptions»' />: el que responde 422. Un <code>ValidationError</code> de Pydantic que se escapa de la ruta no es eso, y FastAPI no sabe qué hacer con él:</p>
        <CodeBlock title="demo_relanzar.py" lang="python" code={CODIGO_RELANZAR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RELANZAR} />) }]} />
        <p>Relanzado como <code>RequestValidationError</code>, el error de los datos sale por el mismo camino que un parámetro malo: 422, con el formato de la sección 6. Para <code>/trm/rendimientos</code>, que en el capítulo 5 respondía 422 con <code>HTTPException</code> cuando el rango tenía una sola observación, <code>servicio.rechazar</code> hace lo mismo sin un modelo de por medio.</p>

        <Box type="warn" label="El mínimo, con aritmética de punto flotante">
            <p>Escrita tal cual, la cuenta {'\\(n(1-\\alpha) \\ge 1\\)'} falla justo en el borde, porque 0,9 y 0,95 no tienen representación binaria exacta:</p>
            <CodeBlock title="demo_minimo.py" lang="python" code={CODIGO_MINIMO} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_MINIMO} />) }]} />
            <p className="mb-0">Al 90 %, el techo de {'\\(1/(1-\\alpha)\\)'} da 11 en lugar de 10, y la comparación directa rechazaría 10 rendimientos. Por eso <code>Metodo</code> redondea antes de tomar el techo.</p>
        </Box>

        <DetectaError
            titulo="Diagnostica la regla del VaR"
            enunciado={<>Una compañera puso la regla de las observaciones suficientes directamente en la ruta. Con noviembre al 95 %, el cliente no recibe un 422. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                'def var_historico(exposicion_id: int, rango: Annotated[RangoFechas, Query()],',
                '                  nivel: Annotated[Nivel, Query()] = 0.95) -> RespuestaVaR:',
                '    exposicion = _buscar(exposicion_id)',
                '    serie = servicio.serie_o_502(rango.desde, rango.hasta)',
                '    n = len(serie) - 1',
                '    if n < math.ceil(round(1 / (1 - nivel), 9)):',
                '        raise ValueError(f"con {n} rendimientos no alcanza")',
                '    ...',
            ]}
            lineaCorrecta={7}
            tipos={[
                'Error de manejo: un ValueError en la ruta no es un error de validación.',
                'Error de lógica: la cuenta del mínimo de rendimientos está al revés.',
                'Error de tipo: la función len() no se puede usar con un objeto SerieTRM.',
                'Error de orden: la serie se pide al servicio antes de buscar la exposición.',
            ]}
            tipoCorrecto={0}
            consecuencias={[
                'El cliente recibe 500 Internal Server Error.',
                'El cliente recibe 422 con el tipo value_error.',
                'El cliente recibe 200 con el VaR calculado igual.',
                'El cliente recibe 404, porque la exposición no se encuentra.',
            ]}
            consecuenciaCorrecta={0}
            explicacion={<>Un <code>ValueError</code> solo se vuelve error de validación dentro de un validador de Pydantic. En el cuerpo de la ruta es una excepción cualquiera, y sale como 500. Hay que lanzar la regla desde un modelo y relanzar su <code>ValidationError</code> como <code>RequestValidationError</code>, o llamar a <code>servicio.rechazar</code>.</>}
            impacto={<>La cuenta, en cambio, está bien: <code>math.ceil(round(…, 9))</code> es la de <code>Metodo</code>.</>}
        />

        <Comparador
            titulo="¿Dos reglas para el mismo hueco?"
            enunciado={<>El capítulo 6 habló de «huecos de más de unos días». Compara la regla de <code>trm-api</code> con una que cuenta días entre observaciones.</>}
            lang="python"
            a={{ etiqueta: 'Versión A (trm-api)', codigo: `def huecos(o):
    return [(a, b) for a, b in zip(o, o[1:])
            if (b.desde - a.hasta).days != 1]` }}
            b={{ etiqueta: 'Versión B', codigo: `def huecos(o):
    return [(a, b) for a, b in zip(o, o[1:])
            if (b.desde - a.desde).days > 5]` }}
            pregunta="Con la muestra de noviembre sin la fila del 10, ¿qué encuentra cada una?"
            opciones={[
                { texto: 'Las dos encuentran el hueco entre el 9 y el 11 de noviembre', correcta: false },
                { texto: 'A lo encuentra; B no, porque del 7 al 11 hay solo cuatro días', correcta: true, justificacion: 'La observación del sábado 7 rige hasta el lunes 9, y la siguiente empieza el miércoles 11: A ve que falta el martes 10. B solo mira cuántos días hay entre dos desde, y cuatro días es lo que dura un puente festivo normal. Para B, el hueco es invisible (demo_equivalencia.py, abajo).' },
                { texto: 'B lo encuentra; A no, porque la vigencia del 7 ya cubre el 10', correcta: false },
                { texto: 'Ninguna: quitar una fila no deja hueco si la serie sigue ordenada', correcta: false },
            ]}
        />
        <Accordion items={[{ titulo: 'Comprobarlo: demo_equivalencia.py', contenido: (<><CodeBlock title="demo_equivalencia.py" lang="python" code={CODIGO_EQUIVALENCIA} /><CodeBlock lang="text" code={SALIDA_EQUIVALENCIA} /></>) }]} />

        <h3>El horizonte del VaR «diario»</h3>
        <p>El capítulo 6 dejó un detalle pendiente: la observación del viernes rige hasta el lunes. RiskMetrics define el VaR sobre un horizonte fijado de antemano <Cita k='jpmorgan1996' loc='p. 6' />, pero el rendimiento entre dos observaciones seguidas de la TRM no siempre cubre un día. <code>Muestra</code> lo cuenta en <code>dias_por_rendimiento</code>:</p>
        <CodeBlock title="demo_horizonte.py" lang="python" code={CODIGO_HORIZONTE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_HORIZONTE} />) }]} />
        <p>De los 213 rendimientos, 163 cubren un día. Los otros 50 cruzan un fin de semana o un festivo: 2 cubren dos días, 28 cubren tres, 19 cubren cuatro (casi todos empiezan un sábado antes de un lunes festivo) y uno cubre cinco, del jueves 2 al lunes 6 de abril. El VaR que <code>trm-api</code> llama histórico mezcla esos horizontes. <code>trm-api</code> no lo corrige: llevar cada rendimiento a un día exige un supuesto sobre cómo crece el riesgo con el tiempo, que el curso no ha presentado. Lo que sí hace es decirlo en la respuesta.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>Un comité de riesgo lee «VaR diario al 95 %: 5,79 millones de pesos» en un informe hecho con <code>trm-api</code>. ¿Qué le dirías?</>}
            opciones={[
                { texto: 'Nada: un rendimiento entre observaciones es un rendimiento diario', correcta: false },
                { texto: 'Que el horizonte no es un día: 50 de 213 rendimientos cubren de 2 a 5', correcta: true, justificacion: 'El VaR se define sobre un horizonte fijo, y aquí casi una cuarta parte de los rendimientos cubre más de un día. La cifra es la de «una observación a la siguiente», y dias_por_rendimiento lo muestra. Corregirlo exige un supuesto sobre cómo escala el riesgo con el tiempo, que hay que declarar si se hace.' },
                { texto: 'Que hay que quitar los rendimientos de fin de semana para que sea diario', correcta: false },
                { texto: 'Que el VaR con 213 rendimientos es diario y con 16 no lo es', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 5. La respuesta anidada */

const AnidadaSection = () => (
    <div className="prose-lp">
        <h3>Un número no se puede leer solo</h3>
        <p>En <code>cap-06</code>, el VaR salía plano: el <code>id</code> de la exposición, el nivel, cuántos rendimientos, la TRM de cierre y la cifra, todo al mismo nivel. En <code>cap-07</code>, la respuesta se organiza por lo que significa cada parte. Cada campo de un modelo de Pydantic tiene un tipo, y ese tipo puede ser otro modelo; así se declaran objetos JSON anidados, con sus nombres, tipos y validaciones, a la profundidad que haga falta <Cita k='fastapi-doc-nested' loc='«Nested Models»' />:</p>
        <CodeBlock title="src/modelos.py (RespuestaVaR)" lang="python" code={CODIGO_RESPUESTA} />
        <p><code>Exposicion</code> es la del capítulo 6, <code>ObservacionTRM</code> la del 4, y <code>Muestra</code> y <code>Metodo</code> los de este capítulo. Con la muestra de enero a noviembre:</p>
        <CodeBlock title="demo_anidada.py" lang="python" code={CODIGO_ANIDADA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ANIDADA} />) }]} />
        <p>El VaR es el mismo del capítulo 6, 5 787 846,92 pesos; lo que cambia es todo lo que viaja con él. Quien lo lee sabe con qué observaciones salió, cuántos días cubre cada rendimiento, con qué método y a qué nivel, y con qué TRM se pasó a pesos.</p>

        <h3>El camino de un error</h3>
        <p>La última parte del guion daña un campo que está dos niveles adentro. El primer elemento de <code>loc</code> es el campo donde ocurrió el error y, si el campo es un submodelo, los siguientes dicen dónde, adentro <Cita k='pydantic-doc-error-handling' loc='introducción, después de la tabla' />: <code>('muestra', 'huecos', 0, 'sigue')</code>. Y <code>RespuestaVaR</code> no se construye: si falla un hijo, no hay padre a medias.</p>
        <ArbolRespuesta />

        <h3>La respuesta también se valida</h3>
        <p>El tipo de retorno de una ruta no es solo documentación. FastAPI lo usa para validar lo que la ruta devuelve: si falta un campo, el código de la aplicación está roto, y FastAPI responde con un error del servidor en lugar de entregar datos incorrectos <Cita k='fastapi-doc-response-model' loc='introducción, «Validate the returned data»' />:</p>
        <CodeBlock title="demo_respuesta_invalida.py" lang="python" code={CODIGO_RESPUESTA_INVALIDA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RESPUESTA_INVALIDA} />) }]} />
        <p>Es un 500, no un 422, y está bien que lo sea: la culpa no es del cliente. El <code>loc</code> empieza por <code>response</code>, y eso dice dónde buscar.</p>
    </div>
);

/* ------------------------------------------------------------ 6. El 422 a fondo */

const RechazosSection = () => (
    <div className="prose-lp">
        <h3>Qué quiere decir 422</h3>
        <p>El 422 dice que el servidor entiende el tipo de contenido de la petición y que su sintaxis es correcta, pero que no pudo procesar lo que pedía <Cita k='fielding2022semantics' loc='§15.5.21' />. Hoy se llama <em>Unprocessable Content</em>; viene de la especificación de WebDAV <Cita k='fielding2022semantics' loc='apéndice B.3' />, donde se llamaba <em>Unprocessable Entity</em> <Cita k='dusseault2007webdav' loc='§11.2' />. El RFC lo define sobre el contenido de la petición; FastAPI lo usa también para la consulta, y <code>trm-api</code> sigue esa convención en los dos casos de esta semana: un <code>nivel</code> de 1,2 está bien escrito y no tiene sentido; un rango de noviembre está bien escrito y no alcanza para el 95 %.</p>
        <p>El cuerpo por defecto, <code>{'{"detail": [...]}'}</code>, lo leíste campo por campo en el capítulo 4. Tiene dos problemas para <code>trm-api</code>: un NaN en el cuerpo lo tumba (sección 3), y sus nombres (<code>loc</code>, <code>type</code>, <code>msg</code>) son los de Pydantic, no los del contrato del servicio.</p>

        <h3>El manejador propio</h3>
        <p>Para cambiarlo, se registra una función para <code>RequestValidationError</code> con <code>@app.exception_handler</code>; recibe la petición y la excepción <Cita k='fastapi-doc-errors' loc='«Override request validation exceptions»' />. En <code>trm-api</code>, el cuerpo de todo 422 es un <code>Rechazos</code>:</p>
        <CodeBlock title="src/modelos.py (Rechazo y Rechazos)" lang="python" code={CODIGO_MODELOS_RECHAZO} />
        <CodeBlock title="src/app.py (lo nuevo en cap-07)" lang="python" code={CODIGO_MANEJADOR} />
        <p>El manejador no inventa nada: renombra lo que Pydantic ya trae, pasa el <code>loc</code> a texto, deja fuera la excepción del contexto, escribe NaN e infinito como texto y anota el rechazo en una bitácora. Como todo error de validación pasa por él, también los de las reglas de la sección 4, todos los 422 del servicio tienen la misma forma.</p>
        <CodeBlock title="demo_rechazos.py" lang="python" code={CODIGO_RECHAZOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RECHAZOS} />) }]} />

        <DosFormatos />

        <h3>Que <code>/docs</code> diga la verdad</h3>
        <p>La salida tiene tres aplicaciones, y dos mienten:</p>
        <ul>
            <li><strong><code>trm-api</code>:</strong> el manejador arma <code>Rechazos</code>, y cada ruta que valida algo lo declara con <code>responses=RECHAZOS</code>. FastAPI toma el modelo, genera su esquema JSON y lo pone en su lugar del esquema <Cita k='fastapi-doc-additional-responses' loc='«Additional Response with model»' />. El contrato y el cuerpo coinciden.</li>
            <li><strong>Por defecto:</strong> el mismo router, sin el manejador. <code>/openapi.json</code> anuncia <code>Rechazos</code>, porque el router lo declara, pero el cuerpo que sale es <code>{'{"detail": [...]}'}</code>.</li>
            <li><strong>Sin declarar:</strong> con el manejador, pero sin <code>responses=</code>. El cuerpo es <code>{'{"rechazos": [...]}'}</code> y <code>/openapi.json</code> sigue anunciando <code>HTTPValidationError</code>.</li>
        </ul>
        <p>El manejador y la declaración van juntos. <code>tests/test_contrato.py</code> de <code>cap-07</code> lo comprueba: las rutas que reciben parámetros publican <code>Rechazos</code> en el 422.</p>

        <h3>La bitácora de rechazos</h3>
        <p>Cada 422 deja una línea en el registro <code>trm_api.rechazos</code>: el método, la ruta, cuántos motivos y qué reglas. Leída al final del día, responde dos preguntas distintas: cuántas peticiones se rechazaron, y qué reglas rechazan más. No son la misma cuenta: el POST de la salida es una petición rechazada con dos motivos, y la muestra sin la fila del 10 es una consulta con dos reglas. Si <code>pocas_observaciones</code> aparece todos los días, no es que los clientes se equivoquen: es que el servicio les ofrece un nivel por defecto que sus rangos no alcanzan.</p>

        <Box type="info" label="El estándar: Problem Details (RFC 9457)">
            <p>Los códigos de estado no siempre alcanzan para explicar un error, y menos a un programa que consume una API. El RFC 9457 define un formato JSON para los «detalles del problema», con su propio tipo de medio, <code>application/problem+json</code> <Cita k='nottingham2023problem' loc='§1' />. Sus miembros son <code>type</code>, <code>status</code>, <code>title</code>, <code>detail</code> e <code>instance</code> <Cita k='nottingham2023problem' loc='§3.1' />, y cada tipo de problema puede agregar los suyos; el ejemplo del propio RFC para un error de validación agrega <code>errors</code>, una lista con cada falla y su ubicación <Cita k='nottingham2023problem' loc='§3.2' />.</p>
            <p className="mb-0"><code>Rechazos</code> se parece a ese <code>errors</code>. <code>trm-api</code> no adopta el estándar completo porque cambiaría también el <code>Error {'{detail}'}</code> del 404, el 409 y el 502 del capítulo 6. Si tu API la van a consumir terceros que no controlas, conviene adoptar el estándar completo: es el formato que ellos pueden conocer de antemano.</p>
        </Box>

        <OrdenaPasos
            titulo="De la consulta al 422 propio"
            enunciado={<>Ordena lo que pasa con <code>GET /exposiciones/1/var</code> para noviembre al 95 %, desde que llega la petición hasta que el cliente recibe la respuesta.</>}
            lang="text"
            pasos={[
                'FastAPI valida desde, hasta y nivel con RangoFechas y Nivel',
                'La ruta busca la exposición y pide la serie a la fuente',
                '_Calculo valida la muestra y el método con los datos',
                'Metodo lanza PydanticCustomError pocas_observaciones',
                'La ruta relanza el ValidationError como RequestValidationError',
                'rechazo_explicado arma Rechazos y escribe en la bitácora',
                'El cliente recibe 422 con la lista de rechazos',
            ]}
            pista="Primero se valida lo que llega en la petición; las reglas que dependen de los datos solo pueden correr cuando la ruta ya tiene la serie."
        />

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Tu cliente recibe este 422: <code>{'{"rechazos": [{"campo": "muestra", "regla": "hueco_en_la_serie", "contexto": {"vence": "2026-11-09", "sigue": "2026-11-11", "huecos": 1}}, {"campo": "metodo", "regla": "pocas_observaciones", "contexto": {"n": 15, "nivel": "95%", "cola": "5%", "minimo": 20}}]}'}</code>. ¿Qué debería hacer?</>}
            opciones={[
                { texto: 'Esperar a que llegue la fila del 10 y repetir la misma consulta', correcta: false },
                { texto: 'Bajar el nivel al 90 %, porque así desaparecen los dos rechazos', correcta: false },
                { texto: 'Resolver el hueco y, además, ampliar el rango o bajar el nivel', correcta: true, justificacion: 'Son dos reglas independientes. Aun con la fila del 10, noviembre tiene 16 rendimientos, y el 95 % pide 20. Bajar el nivel al 90 % deja en pie el hueco, que no depende del nivel.' },
                { texto: 'Reportar un error del servidor, porque un 422 no depende del cliente', correcta: false },
            ]}
        /></Ejercicio>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="Las reglas del VaR y el 422 propio"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con noviembre al 95 %, tu ruta responde 422 con un rechazo en <code>metodo</code>, regla <code>pocas_observaciones</code> y contexto <code>{'{"n": 16, "nivel": "95%", "cola": "5%", "minimo": 20}'}</code>; al 90 %, 200 con <code>var_cop</code> 1386704.03.</li>
                    <li>Con enero a noviembre al 95 %, <code>var_cop</code> es 5787846.92 y <code>dias_por_rendimiento</code> es <code>{'{"1": 163, "2": 2, "3": 28, "4": 19, "5": 1}'}</code>.</li>
                    <li>Sin la fila del 10 de noviembre, llegan dos rechazos: <code>muestra</code> con <code>hueco_en_la_serie</code> y <code>metodo</code> con <code>pocas_observaciones</code>.</li>
                    <li>Un NaN en el cuerpo de <code>POST /exposiciones</code> da 422, no 500; <code>/openapi.json</code> publica <code>Rechazos</code> en el 422 de cada ruta que lo declara.</li>
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero. Cuando termines, compara con <code>src/modelos.py</code>, <code>src/app.py</code> y <code>tests/test_validacion.py</code> de la etiqueta <code>cap-07</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Parte de <code>trm-api</code> en <code>cap-06</code>. Escribe <code>Nivel</code>, <code>Metodo</code> con la regla <code>pocas_observaciones</code> y <code>Muestra</code> con la regla <code>hueco_en_la_serie</code>, las dos con <code>PydanticCustomError</code> y su contexto.</li>
                <li>Cambia la ruta del VaR para que devuelva un <code>RespuestaVaR</code> y relance como <code>RequestValidationError</code> lo que no pase las reglas.</li>
                <li>Escribe el manejador del 422 y declara <code>Rechazos</code> en <code>responses=</code> de cada ruta que valida algo.</li>
                <li>Escribe las pruebas con <code>TestClient</code> y las muestras congeladas: una por regla, el NaN, y el 422 publicado en <code>/openapi.json</code>. Actualiza las del capítulo 6 que cambian.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a tu copia de <code>trm-api</code>, con un commit por paso.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>Lo que <code>trm-api</code> hizo esta semana, tu proyecto lo hace en el trabajo autónomo: rangos lógicos donde algo es imposible, una regla de rango estadístico con su referencia, una descripción en cada campo y un 422 que explica el rechazo.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Cada campo numérico o de texto de tus esquemas tiene el rango lógico que le corresponde con <code>Field</code>: un monto mayor que cero, una tasa entre 0 y 1, un nombre que no esté vacío. Si un campo no tiene límite, el README dice por qué.</li>
            <li>Al menos una regla de rango estadístico sobre tus datos, con su referencia: de dónde sale el umbral y cuándo lo calculaste. Decide si tu regla marca o rechaza, y justifícalo en el README.</li>
            <li>Cada campo de tus esquemas tiene <code>description</code>, y <code>/docs</code> la muestra.</li>
            <li>Al menos una regla con <code>PydanticCustomError</code>, con un tipo propio y su contexto.</li>
            <li>Todo 422 de tu API sale con el mismo cuerpo, armado por un manejador de <code>RequestValidationError</code>, y cada ruta que valida algo lo declara en <code>responses=</code>.</li>
            <li>Hay una prueba con <code>TestClient</code> por cada regla, y una prueba del contrato que revisa el 422 que publica <code>/openapi.json</code>.</li>
        </ol>

        <h3>Rúbrica</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Criterio</th><th>%</th><th>Logrado</th><th>En proceso</th><th>No logrado</th></tr></thead>
                <tbody>
                    <tr><td>Rangos lógicos</td><td>20 %</td><td>Cada campo tiene el límite que le corresponde, o el README dice por qué no lo tiene.</td><td>Hay límites, pero faltan en campos que los necesitan.</td><td>Los esquemas aceptan montos negativos o textos vacíos.</td></tr>
                    <tr><td>Rango estadístico</td><td>20 %</td><td>La regla tiene una referencia reproducible y una política (marcar o rechazar) justificada.</td><td>Hay regla, pero el umbral no tiene referencia o la política no se justifica.</td><td>No hay regla de rango estadístico.</td></tr>
                    <tr><td>Descripciones</td><td>15 %</td><td>Todos los campos tienen <code>description</code> y se ven en <code>/docs</code>.</td><td>Faltan en algunos campos.</td><td>Ningún campo la tiene.</td></tr>
                    <tr><td>El 422 propio</td><td>20 %</td><td>Un manejador da a todo 422 el mismo cuerpo, sin 500 con NaN, y <code>/docs</code> lo publica.</td><td>Hay manejador, pero <code>/docs</code> anuncia otro cuerpo, o alguna regla sale con otro formato.</td><td>El 422 es el de FastAPI, o el manejador produce 500.</td></tr>
                    <tr><td>Pruebas</td><td>25 %</td><td>Sin red, una por regla y una del contrato; <code>python -m pytest</code> pasa con el Wi-Fi apagado.</td><td>Faltan pruebas de algunas reglas, o alguna usa la red.</td><td>No hay pruebas, o no pasan.</td></tr>
                    <tr><td><strong>Total</strong></td><td><strong>100 %</strong></td><td colSpan={3}></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>adaptada de la rúbrica de la actividad aplicada de la versión anterior de este capítulo</Fuente>
        <p>Este trabajo es insumo del criterio C4 del Taller del Corte II, «Contratos HTTP y validación», que ya evalúa los capítulos 6 y 7: no se califica dos veces lo mismo.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto. La fecha de la entrega la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus reglas: de dónde sale su umbral, por qué marca o rechaza, y qué responde tu API cuando no se cumple.</p>
    </div>
);

/* ------------------------------------------------------------ 8. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Distinguir', desc: 'Lo imposible (rango lógico) de lo improbable (rango estadístico)' },
            { num: 2, title: 'Marcar', desc: 'Al recoger, lo raro se marca y no se tira' },
            { num: 3, title: 'Negarse', desc: 'Al servir, las reglas que dependen de los datos responden 422' },
            { num: 4, title: 'Explicar', desc: 'Un error con nombre, motivo y contexto' },
            { num: 5, title: 'Anidar', desc: 'La cifra viaja con la muestra y el método que la produjeron' },
            { num: 6, title: 'Publicar', desc: 'El mismo 422 en el cuerpo y en /docs' },
        ]} />

        <h3>Puente al capítulo 8</h3>
        <p>El umbral de la revisión, 0,10, y el nivel por defecto del VaR, 0,95, quedaron escritos en el código. Si mañana el comité de riesgo pide el 99 % por defecto, hay que cambiar el código y volver a desplegar. En el capítulo 8, esos valores pasan a una configuración que se lee al arrancar el servicio, y la fuente de la TRM, que hasta ahora las pruebas cambian a mano con <code>servicio.fuente</code>, se inyecta con <code>Depends</code>.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Un «3.235» sin coma entra como TRM. ¿Qué regla lo detecta en trm-api?',
                opciones: [
                    { texto: 'gt=0 en ObservacionTRM, porque 3,235 es demasiado pequeño', correcta: false },
                    { texto: 'allow_inf_nan=False, porque 3,235 no es un número finito', correcta: false },
                    { texto: 'La revisión de saltos: un log-rendimiento de −6,91', correcta: true },
                    { texto: 'numero_colombiano, porque el texto tiene un punto de miles', correcta: false },
                ],
                justificacion: '3,235 es positivo y finito: pasa todo el rango lógico. Solo una regla que lo compara con una referencia, el salto frente a la observación anterior, lo ve.',
            },
            {
                pregunta: '¿Por qué /trm/revision marca las observaciones sospechosas en vez de rechazarlas?',
                opciones: [
                    { texto: 'Porque rechazar al recoger achica la cola y el VaR', correcta: true },
                    { texto: 'Porque un 422 en la ingesta tumbaría todo el servicio', correcta: false },
                    { texto: 'Porque FastAPI no deja rechazar datos en una ruta GET', correcta: false },
                    { texto: 'Porque el umbral de 10 % no se puede calcular', correcta: false },
                ],
                justificacion: 'Lo raro puede ser un día raro de verdad. Tirar los rendimientos de más del 1 % de enero a noviembre baja el VaR al 95 % de 5,79 a 3,47 millones de pesos.',
            },
            {
                pregunta: 'Un PydanticCustomError tiene el mensaje "cola del {cola:.0%}" y ctx {"cola": 0.05}. ¿Qué sale en msg?',
                opciones: [
                    { texto: 'cola del 5%, con el formato aplicado', correcta: false },
                    { texto: 'cola del 0.05, sin el formato aplicado', correcta: false },
                    { texto: 'cola del {cola:.0%}, tal cual se escribió', correcta: true },
                    { texto: 'Un KeyError, porque la clave cola:.0% no existe', correcta: false },
                ],
                justificacion: 'La plantilla solo sustituye {nombre}. Las cifras se formatean antes de ponerlas en el contexto.',
            },
            {
                pregunta: 'Dentro de una ruta, la validación de un modelo lanza ValidationError y nadie lo atrapa. ¿Qué recibe el cliente?',
                opciones: [
                    { texto: '422, porque es un error de validación', correcta: false },
                    { texto: '500, porque FastAPI no lo maneja', correcta: true },
                    { texto: '400, porque la petición estaba mal', correcta: false },
                    { texto: '200, con el error en el cuerpo', correcta: false },
                ],
                justificacion: 'FastAPI responde 422 a un RequestValidationError. Un ValidationError que se escapa de la ruta es una excepción cualquiera: hay que relanzarlo.',
            },
            {
                pregunta: 'Con el manejador del 422 registrado, pero sin responses= en las rutas, ¿qué publica /docs para el 422?',
                opciones: [
                    { texto: 'Rechazos, porque FastAPI lee el manejador registrado', correcta: false },
                    { texto: 'Nada: el 422 desaparece del esquema', correcta: false },
                    { texto: 'HTTPValidationError, el cuerpo por defecto', correcta: true },
                    { texto: 'Un error al generar el esquema de la API', correcta: false },
                ],
                justificacion: 'FastAPI no lee el cuerpo del manejador para escribir el esquema. Sin declararlo, /docs anuncia un cuerpo que ya no sale.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://pydantic.dev/docs/validation/latest/concepts/validators/" target="_blank" rel="noopener">«Validators»</a>, de la documentación de Pydantic: los validadores wrap y plain, que este capítulo no usa, y el contexto de validación.</li>
            <li><a href="https://fastapi.tiangolo.com/tutorial/handling-errors/" target="_blank" rel="noopener">«Handling Errors»</a>, de la documentación de FastAPI: manejadores para tus propias excepciones y para <code>HTTPException</code>.</li>
        </ul>

        <Referencias />
    </div>
);
