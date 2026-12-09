/* ============================================================
   CAPÍTULO 4 — secciones propias, reescritas a mano (2026-12-08)

   Salen del plan PLAN_TAREA_CAPITULO_04_CONTENIDO.md (C4-A a C4-J, aprobado
   por el docente el 2026-12-08) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (pydantic 2.14.4, fastapi 0.165.2, pandas 3.1.2) el 2026-12-08 sobre la
      muestra congelada de noviembre de 2026 (trm-api, etiqueta cap-04), sin red.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/04.yaml.
    · Tuteo (C1-H). Es la semana de estudio autónomo: cada ejercicio se
      corrige solo y el reto dice cómo saber que quedó bien.
   ============================================================ */

const CODIGO_MODELO = `from datetime import date
from typing import Annotated

from pydantic import AliasChoices, BaseModel, Field


class ObservacionTRM(BaseModel):
    """Una fila de la TRM: un valor vigente entre dos fechas (inclusive)."""

    valor: Annotated[float, Field(gt=0, allow_inf_nan=False)]
    desde: Annotated[date, Field(validation_alias=AliasChoices("desde", "vigenciadesde"))]
    hasta: Annotated[date, Field(validation_alias=AliasChoices("hasta", "vigenciahasta"))]`;

const CODIGO_USAR_MODELO = `import json
from datetime import date
from modelos import ObservacionTRM

with open("trm_2026_11.json", encoding="utf-8") as f:
    filas = json.load(f)

print(filas[0])
obs = ObservacionTRM.model_validate(filas[0])
print(repr(obs))
print(obs == ObservacionTRM(valor=3182.99, desde=date(2026, 10, 31), hasta=date(2026, 11, 3)))
try:
    ObservacionTRM(3182.99, date(2026, 10, 31), date(2026, 11, 3))
except TypeError as error:
    print("TypeError:", error)`;

const SALIDA_USAR_MODELO = `{'valor': '3182.99', 'unidad': 'COP', 'vigenciadesde': '2026-10-31T00:00:00.000', 'vigenciahasta': '2026-11-03T00:00:00.000'}
ObservacionTRM(valor=3182.99, desde=datetime.date(2026, 10, 31), hasta=datetime.date(2026, 11, 3))
True
TypeError: BaseModel.__init__() takes 1 positional argument but 4 were given`;

const CODIGO_FIELD_VIEJO = `from datetime import date
from pydantic import BaseModel, Field


class ObservacionTRM(BaseModel):
    valor: float = Field(..., gt=0)
    desde: date = Field(..., validation_alias="vigenciadesde")
    hasta: date = Field(..., validation_alias="vigenciahasta")`;

const CODIGO_PREDICE = `from pydantic import ValidationError
from modelos import ObservacionTRM

fechas = {"vigenciadesde": "2026-11-04T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"}
for valor in [" 3235.59 ", 3235, "3_235.59", True, "3.235,59", "1e3"]:
    try:
        print(repr(valor), "->", ObservacionTRM.model_validate({**fechas, "valor": valor}).valor)
    except ValidationError as error:
        print(repr(valor), "-> rechazado:", error.errors()[0]["type"])`;

const SALIDA_PREDICE = `' 3235.59 ' -> 3235.59
3235 -> 3235.0
'3_235.59' -> 3235.59
True -> 1.0
'3.235,59' -> rechazado: float_parsing
'1e3' -> 1000.0`;

const CODIGO_ESTRICTO = `from pydantic import ValidationError
from modelos import ObservacionTRM

fila = {"valor": "3182.99", "unidad": "COP",
        "vigenciadesde": "2026-10-31T00:00:00.000", "vigenciahasta": "2026-11-03T00:00:00.000"}
print(ObservacionTRM.model_validate(fila))
try:
    ObservacionTRM.model_validate(fila, strict=True)
except ValidationError as error:
    for e in error.errors():
        print(e["loc"], e["type"], "|", e["msg"])`;

const SALIDA_ESTRICTO = `valor=3182.99 desde=datetime.date(2026, 10, 31) hasta=datetime.date(2026, 11, 3)
('valor',) float_type | Input should be a valid number
('vigenciadesde',) date_type | Input should be a valid date
('vigenciahasta',) date_type | Input should be a valid date`;

const CODIGO_FALTANTES = `from datetime import date
from pydantic import BaseModel, ValidationError


class Dia(BaseModel):
    fecha: date
    trm: float | None        # obligatorio, pero puede venir vacío
    nota: str = ""           # opcional: si no viene, vale ""


print(Dia(fecha="2026-11-01", trm=None))
try:
    Dia(fecha="2026-11-01")
except ValidationError as error:
    e = error.errors()[0]
    print(e["type"], e["loc"])`;

const SALIDA_FALTANTES = `fecha=datetime.date(2026, 11, 1) trm=None nota=''
missing ('trm',)`;

const CODIGO_NAN = `import math
import statistics
from typing import Annotated

from pydantic import BaseModel, Field, ValidationError


class Libre(BaseModel):
    valor: float


class Positivo(BaseModel):
    valor: Annotated[float, Field(gt=0)]


print(Libre(valor="nan").valor)
print(math.nan == math.nan, math.isnan(math.nan))
print(statistics.mean([3182.99, math.nan, 3235.59]))
try:
    statistics.mean([3182.99, None, 3235.59])
except TypeError as error:
    print("TypeError:", error)
for texto in ["nan", "inf"]:
    try:
        print(texto, "con gt=0:", Positivo(valor=texto).valor)
    except ValidationError as error:
        print(texto, "con gt=0:", error.errors()[0]["type"])`;

const SALIDA_NAN = `nan
False True
nan
TypeError: can't convert type 'NoneType' to numerator/denominator
nan con gt=0: greater_than
inf con gt=0: inf`;

const CODIGO_MODELO_COMPLETO = `"""La observación de la TRM como modelo de Pydantic (capítulo 4).

Sustituye a \`a_registro\` del capítulo 2 y a la dataclass del capítulo 3: la fila cruda de la API
entra con \`ObservacionTRM.model_validate(fila)\` y sale con \`model_dump(mode="json")\`.
"""
from datetime import date
from typing import Annotated

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator, model_validator


class ObservacionTRM(BaseModel):
    """Una fila de la TRM: un valor vigente entre dos fechas (inclusive)."""

    model_config = ConfigDict(frozen=True)

    valor: Annotated[float, Field(gt=0, allow_inf_nan=False)]
    desde: Annotated[date, Field(validation_alias=AliasChoices("desde", "vigenciadesde"))]
    hasta: Annotated[date, Field(validation_alias=AliasChoices("hasta", "vigenciahasta"))]

    @field_validator("valor", mode="before")
    @classmethod
    def numero_colombiano(cls, v: object) -> object:
        """Acepta «3.235,59» (punto de miles y coma decimal) y rechaza True y False."""
        if isinstance(v, bool):
            raise ValueError("un booleano no es una TRM")
        if isinstance(v, str) and "," in v:
            return v.replace(".", "").replace(",", ".")
        return v

    @model_validator(mode="after")
    def vigencia_en_orden(self) -> "ObservacionTRM":
        if self.desde > self.hasta:
            raise ValueError(f"vigencia invertida: {self.desde} > {self.hasta}")
        return self`;

const CODIGO_VALIDADORES = `from pydantic import ValidationError
from modelos import ObservacionTRM

dia = {"vigenciadesde": "2026-11-04T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"}
print(ObservacionTRM.model_validate({**dia, "valor": "3.235,59"}).valor)
for malo in [{**dia, "valor": True},
             {"valor": "3235.59", "vigenciadesde": "2026-11-05", "vigenciahasta": "2026-11-04"}]:
    try:
        ObservacionTRM.model_validate(malo)
    except ValidationError as error:
        e = error.errors()[0]
        print(e["type"], "|", e["msg"])

obs = ObservacionTRM.model_validate({**dia, "valor": "3235.59"})
try:
    obs.valor = 0.0
except ValidationError as error:
    print(error.errors()[0]["type"])
print(len({obs, ObservacionTRM.model_validate({**dia, "valor": 3235.59})}))`;

const SALIDA_VALIDADORES = `3235.59
value_error | Value error, un booleano no es una TRM
value_error | Value error, vigencia invertida: 2026-11-05 > 2026-11-04
frozen_instance
1`;

const CODIGO_ASIGNACION = `from pydantic import BaseModel, ConfigDict, ValidationError


class Suelta(BaseModel):
    valor: float


class Vigilada(BaseModel):
    model_config = ConfigDict(validate_assignment=True)
    valor: float


s = Suelta(valor=3182.99)
s.valor = "tres mil"          # nadie lo revisa
print(repr(s.valor))

v = Vigilada(valor=3182.99)
try:
    v.valor = "tres mil"
except ValidationError as error:
    print(error.errors()[0]["type"])`;

const SALIDA_ASIGNACION = `'tres mil'
float_parsing`;

const CODIGO_DECIMALES = `from decimal import Decimal
from typing import Annotated
from pydantic import BaseModel, Field, ValidationError


class ConFloat(BaseModel):
    valor: Annotated[float, Field(gt=0)]


class ConDecimal(BaseModel):
    valor: Annotated[Decimal, Field(gt=0, decimal_places=2)]


print(ConFloat(valor="3182.995").valor)
print(ConDecimal(valor="3182.99").valor)
try:
    ConDecimal(valor="3182.995")
except ValidationError as error:
    e = error.errors()[0]
    print(e["type"], "|", e["msg"])`;

const SALIDA_DECIMALES = `3182.995
3182.99
decimal_max_places | Decimal input should have no more than 2 decimal places`;

const CODIGO_TRAZA = `from pydantic import BaseModel, Field, field_validator, model_validator


class Traza(BaseModel):
    valor: float = Field(gt=0)

    @field_validator("valor", mode="before")
    @classmethod
    def antes(cls, v):
        print("before:", repr(v))
        return v

    @field_validator("valor", mode="after")
    @classmethod
    def despues(cls, v):
        print("after:", repr(v))
        return v

    @model_validator(mode="after")
    def modelo(self):
        print("model_validator:", repr(self.valor))
        return self


Traza(valor="3182.99")`;

const CODIGO_SERIALIZAR = `import json
from modelos import ObservacionTRM

with open("trm_2026_11.json", encoding="utf-8") as f:
    obs = ObservacionTRM.model_validate(json.load(f)[0])

print(obs.model_dump())
print(obs.model_dump(mode="json"))
texto = obs.model_dump_json()
print(texto)
print(ObservacionTRM.model_validate_json(texto) == obs)`;

const SALIDA_SERIALIZAR = `{'valor': 3182.99, 'desde': datetime.date(2026, 10, 31), 'hasta': datetime.date(2026, 11, 3)}
{'valor': 3182.99, 'desde': '2026-10-31', 'hasta': '2026-11-03'}
{"valor":3182.99,"desde":"2026-10-31","hasta":"2026-11-03"}
True`;

const CODIGO_ESQUEMA = `import json
from modelos import ObservacionTRM

print(json.dumps(ObservacionTRM.model_json_schema(), indent=2, ensure_ascii=False))`;

const SALIDA_ESQUEMA = `{
  "description": "Una fila de la TRM: un valor vigente entre dos fechas (inclusive).",
  "properties": {
    "valor": {
      "exclusiveMinimum": 0,
      "title": "Valor",
      "type": "number"
    },
    "desde": {
      "format": "date",
      "title": "Desde",
      "type": "string"
    },
    "hasta": {
      "format": "date",
      "title": "Hasta",
      "type": "string"
    }
  },
  "required": [
    "valor",
    "desde",
    "hasta"
  ],
  "title": "ObservacionTRM",
  "type": "object"
}`;

const CODIGO_ERRORES = `import json
from pydantic import ValidationError
from modelos import ObservacionTRM

try:
    ObservacionTRM.model_validate({"valor": "tres mil", "vigenciadesde": "ayer"})
except ValidationError as error:
    print(error.error_count(), "errores")
    cuerpo = {"detail": error.errors(include_url=False)}
    print(json.dumps(cuerpo, indent=2, ensure_ascii=False, default=str))`;

const SALIDA_ERRORES = `3 errores
{
  "detail": [
    {
      "type": "float_parsing",
      "loc": [
        "valor"
      ],
      "msg": "Input should be a valid number, unable to parse string as a number",
      "input": "tres mil"
    },
    {
      "type": "date_from_datetime_parsing",
      "loc": [
        "vigenciadesde"
      ],
      "msg": "Input should be a valid date or datetime, input is too short",
      "input": "ayer",
      "ctx": {
        "error": "input is too short"
      }
    },
    {
      "type": "missing",
      "loc": [
        "hasta"
      ],
      "msg": "Field required",
      "input": {
        "valor": "tres mil",
        "vigenciadesde": "ayer"
      }
    }
  ]
}`;

const CODIGO_JSON_ROTO = `from pydantic import ValidationError
from modelos import ObservacionTRM

try:
    ObservacionTRM.model_validate_json('{"valor": "3182.99", "vigenciadesde": "2026-10-31"')
except ValidationError as error:
    e = error.errors()[0]
    print(e["type"], "|", e["msg"])`;

const SALIDA_JSON_ROTO = `json_invalid | Invalid JSON: EOF while parsing an object at line 1 column 50`;

const CODIGO_FASTAPI = `from fastapi import FastAPI
from fastapi.testclient import TestClient
from modelos import ObservacionTRM

app = FastAPI()

@app.post("/observaciones")
def crear(obs: ObservacionTRM) -> ObservacionTRM:
    return obs

cliente = TestClient(app)
for cuerpo in ['{"valor": "3182.99", "desde": "2026-10-31", "hasta": "2026-11-03"}',
               '{"valor": "tres mil", "desde": "2026-10-31", "hasta": "2026-11-03"}',
               '{"valor": "3182.99", "desde": "2026-10-31"']:
    r = cliente.post("/observaciones", content=cuerpo, headers={"Content-Type": "application/json"})
    print(r.status_code, r.json())`;

const SALIDA_FASTAPI = `200 {'valor': 3182.99, 'desde': '2026-10-31', 'hasta': '2026-11-03'}
422 {'detail': [{'type': 'float_parsing', 'loc': ['body', 'valor'], 'msg': 'Input should be a valid number, unable to parse string as a number', 'input': 'tres mil'}]}
422 {'detail': [{'type': 'json_invalid', 'loc': ['body', 42], 'msg': 'JSON decode error', 'input': {}, 'ctx': {'error': "Expecting ',' delimiter"}}]}`;

const CODIGO_DATAFRAMES = `import json
import time
import pandas as pd
from pydantic import TypeAdapter, ValidationError
from modelos import ObservacionTRM

with open("trm_2026_11.json", encoding="utf-8") as f:
    df = pd.DataFrame(json.load(f))
df.loc[3, "valor"] = "tres mil"                       # un dato malo, a propósito

buenas, malas = [], []
for i, fila in enumerate(df.to_dict("records")):
    try:
        buenas.append(ObservacionTRM.model_validate(fila))
    except ValidationError as error:
        malas.append((i, error.errors()[0]["type"]))
print(len(buenas), "buenas;", "malas:", malas)

lista = TypeAdapter(list[ObservacionTRM])
try:
    lista.validate_python(df.to_dict("records"))
except ValidationError as error:
    print(error.errors()[0]["loc"], error.errors()[0]["type"])

grande = pd.concat([df.drop(index=3)] * 1250, ignore_index=True)   # 20 000 filas
t0 = time.perf_counter(); [ObservacionTRM.model_validate(f.to_dict()) for _, f in grande.iterrows()]
t1 = time.perf_counter(); [ObservacionTRM.model_validate(f) for f in grande.to_dict("records")]
t2 = time.perf_counter()
print(f"{len(grande)} filas: iterrows {t1 - t0:.2f} s, to_dict {t2 - t1:.2f} s, {(t1 - t0) / (t2 - t1):.1f} veces")`;

const SALIDA_DATAFRAMES = `16 buenas; malas: [(3, 'float_parsing')]
(3, 'valor') float_parsing
20000 filas: iterrows 0.30 s, to_dict 0.04 s, 7.0 veces`;

/* ------------------------------------------------------------ Figuras */

/* De la fila en texto al modelo y de vuelta: los mismos valores de la
   primera fila de la muestra, tal como los imprime la sección 2 y la 6. */
const FiguraTextoModelo = () => {
    const cajas = [
        { x: 10, titulo: 'La fila de la API', color: '#F3F4F6', borde: '#6b7280', lineas: ['"valor": "3182.99"', '"unidad": "COP"', '"vigenciadesde": "2026-10-31T…"', '"vigenciahasta": "2026-11-03T…"'], pie: 'todo es texto' },
        { x: 230, titulo: 'ObservacionTRM', color: '#EDE9FE', borde: '#3D008D', lineas: ['valor = 3182.99  (float)', 'desde = date(2026, 10, 31)', 'hasta = date(2026, 11, 3)', '«unidad» se ignora'], pie: 'tipos de Python, validados' },
        { x: 450, titulo: 'model_dump(mode="json")', color: '#FEF3C7', borde: '#B45309', lineas: ['"valor": 3182.99', '"desde": "2026-10-31"', '"hasta": "2026-11-03"', ''], pie: 'listo para viajar como JSON' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 660 230" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label="Tres cajas. A la izquierda, la fila de la API con todos los campos en texto. En el centro, ObservacionTRM con un float y dos fechas; el campo unidad se ignora. A la derecha, el diccionario de model_dump en modo json, con el número como número y las fechas como texto ISO. Flechas rotuladas model_validate y model_dump unen las cajas.">
                <defs>
                    <marker id="flecha-m4" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                    </marker>
                </defs>
                {cajas.map((c) => (
                    <g key={c.titulo}>
                        <rect x={c.x} y="30" width="200" height="150" rx="8" fill={c.color} stroke={c.borde} />
                        <text x={c.x + 100} y="52" fontSize="12.5" textAnchor="middle" fontWeight="700" fontFamily="monospace">{c.titulo}</text>
                        <line x1={c.x} y1="62" x2={c.x + 200} y2="62" stroke={c.borde} />
                        {c.lineas.map((l, i) => (
                            <text key={i} x={c.x + 10} y={84 + i * 22} fontSize="10.5" fontFamily="monospace" fill="#111827">{l}</text>
                        ))}
                        <text x={c.x + 100} y="202" fontSize="11" textAnchor="middle" fill="#4b5563">{c.pie}</text>
                    </g>
                ))}
                <line x1="212" y1="105" x2="226" y2="105" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m4)" />
                <text x="220" y="20" fontSize="10.5" textAnchor="middle" fill="#3D008D" fontFamily="monospace">model_validate</text>
                <line x1="432" y1="105" x2="446" y2="105" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m4)" />
                <text x="440" y="20" fontSize="10.5" textAnchor="middle" fill="#3D008D" fontFamily="monospace">model_dump</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. La primera fila de la muestra de noviembre (vigente desde el 31 de octubre): de texto a modelo, y del modelo a algo que se puede enviar.</figcaption>
            <Fuente propia>de la ejecución de las secciones 2 y 6, con datos de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa /></Fuente>
        </figure>
    );
};

/* El capítulo 2 ejecutó esto sobre la misma muestra: 30 días de noviembre,
   14 sin fila propia. La figura repite sus dos cifras, no las recalcula. */
const SesgoPorCero = () => {
    const conVigencias = 3355.76;
    const conCeros = 1794.98;
    const caida = Math.round((1 - conCeros / conVigencias) * 100);

    usePlotly('chart-m4-sesgo',
        () => [
            {
                type: "bar",
                x: ["Cada día con la TRM vigente", "Días sin fila propia en 0"],
                y: [conVigencias, conCeros],
                text: [conVigencias.toLocaleString('es-CO', { minimumFractionDigits: 2 }), conCeros.toLocaleString('es-CO', { minimumFractionDigits: 2 })],
                textposition: "outside",
                cliponaxis: false,
                marker: { color: ["#3D008D", "#ED1E79"], line: { color: "#3D008D", width: 1 } },
                hovertemplate: "<b>%{x}</b><br>media = %{y:,.2f} pesos por dólar<extra></extra>"
            }
        ],
        () => ({
            xaxis: { automargin: true },
            yaxis: { title: { text: "TRM media de noviembre de 2026 (COP por USD)" }, rangemode: "tozero", automargin: true },
            showlegend: false,
            font: { family: "Montserrat, Helvetica Neue, Arial, sans-serif", size: 12, color: "#1E293B" },
            margin: { l: 70, r: 40, t: 30, b: 50 },
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)"
        }), []);

    return (
        <ChartFrame
                id="chart-m4-sesgo"
                height="chart-h-320"
                fuente={<Fuente propia>cifras ejecutadas en el capítulo 2 sobre la muestra de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa /></Fuente>}
                caption={`Figura 2. Noviembre de 2026 tiene 30 días y 14 no tienen fila propia: los cubre la vigencia de la fila anterior. Ponerlos en 0 baja la media de 3355,76 a 1794,98 pesos, un ${caida} % menos, sin que falte un solo número en la tabla.`} />
    );
};

/* El camino de un dato malo hasta el cliente. La línea base encontró que la
   versión anterior decía que un JSON roto daba 400: en FastAPI 0.165.2 da
   422 con type «json_invalid» (ejecutado en la sección 7). */
const FlujoValidacion422 = () => (
    <figure className="my-8">
        <Pipeline steps={[
            { num: 1, title: 'Llega el cuerpo', desc: 'Si no es JSON válido, el error es json_invalid. FastAPI también responde 422.' },
            { num: 2, title: 'El modelo valida', desc: 'Tipos, restricciones como gt=0 y tus validadores, campo por campo.' },
            { num: 3, title: 'ValidationError', desc: 'Una sola excepción con todos los errores: type, loc, msg, input, url y, a veces, ctx.' },
            { num: 4, title: 'Respuesta 422', desc: 'FastAPI pone esa lista en {"detail": [...]}, sin url y con "body" al inicio de cada loc.' },
        ]} />
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Lo que recorre un dato malo, de la petición a la respuesta.</figcaption>
        <Fuente propia>con base en <Cita k='pydantic-doc-error-handling' loc='introducción' narrativa /> y en la ejecución de la sección 7 con FastAPI 0.165.2</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="«Tres mil» pasó sin protestar">
            <p>La semana pasada tu <code>ObservacionTRM</code> aceptó <code>valor="tres mil"</code> y <code>desde="ayer"</code> sin decir nada: una dataclass usa las anotaciones de tipo para escribir su <code>__init__</code>, no para revisarlas. La validación seguía viviendo en <code>a_registro</code>, la función que escribiste a mano en la semana 2.</p>
            <p>Esta semana la observación pasa a ser un <strong>modelo de Pydantic</strong>: las mismas tres anotaciones, pero ahora se cumplen. La fila de la API entra tal cual, en texto, y sale con un <code>float</code> y dos fechas, o con un error que dice exactamente qué está mal. Es el mismo error que, a partir de la semana 6, va a leer quien use tu API.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 4 · <strong>módulo de estudio autónomo</strong>: no hay sesión. Recorres el material a tu ritmo, en orden, con el repositorio abierto.</p>
        <table>
            <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
            <tbody>
                <tr><td>Recorrido del material</td><td><ul>
                    <li>De la fila de texto al modelo (sección 2)</li>
                    <li>Modo laxo y modo estricto (sección 3)</li>
                    <li>Un hueco no es un cero (sección 4)</li>
                    <li>Validadores y configuración (sección 5)</li>
                    <li>Serializar de ida y vuelta, y el contrato (sección 6)</li>
                    <li>Del <code>ValidationError</code> al 422 (sección 7)</li>
                </ul></td></tr>
                <tr><td>Trabajo sobre el proyecto</td><td><ul>
                    <li>El reto de la sección 8: los modelos de entrada y salida de tu proyecto, provocando a propósito cada tipo de error</li>
                    <li>Los ejercicios de cada sección: se corrigen solos</li>
                </ul></td></tr>
                <tr><td>Material de consulta</td><td><ul>
                    <li>La sección 9: validar un DataFrame y una lista entera</li>
                    <li>Las lecturas de la síntesis</li>
                </ul></td></tr>
            </tbody>
        </table>
        <Fuente propia>según el syllabus del curso (semana 4, módulo de estudio autónomo)</Fuente>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">El enlace al repositorio de tu proyecto con lo que pide el reto de la sección 8: tus modelos y las pruebas que provocan cada error. El ejemplo trabajado es la etiqueta <code>cap-04</code> de <code>trm-api</code>. Para correrlo necesitas <code>pydantic==2.14.4</code>, que ya está en su <code>requirements.txt</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. De la fila de texto al modelo */

const ModeloSection = () => (
    <div className="prose-lp">
        <h3>La observación, ahora como modelo</h3>
        <p>Un modelo de Pydantic es una clase que hereda de <code>BaseModel</code> y declara sus campos con anotaciones de tipo. Es casi la dataclass del capítulo 3. Esta es la primera parte de <code>src/modelos.py</code> en <code>trm-api</code>:</p>
        <CodeBlock title="src/modelos.py (primera parte)" lang="python" code={CODIGO_MODELO} />
        <p>Tres cosas nuevas:</p>
        <ul>
            <li><strong><code>Annotated[float, Field(gt=0, allow_inf_nan=False)]</code></strong> dice que <code>valor</code> es un <code>float</code> y le agrega dos restricciones: mayor que cero y finito. Para un revisor de tipos como mypy, el campo sigue siendo un <code>float</code>; Pydantic usa lo demás para validar <Cita k='pydantic-doc-fields' loc='«The annotated pattern»' />.</li>
            <li><strong><code>validation_alias=AliasChoices("desde", "vigenciadesde")</code></strong> permite que el campo <code>desde</code> se llene con la clave <code>desde</code> o con la que usa la API, <code>vigenciadesde</code>. Si llegan las dos, gana la primera de la lista <Cita k='pydantic-doc-alias' loc='«AliasPath and AliasChoices»' />.</li>
            <li><strong>No hay <code>__init__</code></strong>: lo escribe Pydantic, como lo escribía <code>@dataclass</code>.</li>
        </ul>

        <h3>La fila cruda entra directo</h3>
        <CodeBlock title="usar_modelo.py" lang="python" code={CODIGO_USAR_MODELO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_USAR_MODELO} />) }]} />
        <FiguraTextoModelo />
        <p>Línea por línea:</p>
        <ul>
            <li><strong><code>model_validate(filas[0])</code></strong> recibe el diccionario tal como lo devolvió la API. <code>"3182.99"</code> se volvió <code>3182.99</code> y el texto de la fecha se volvió un <code>date</code>. No es un descuido: Pydantic puede convertir los datos de entrada para que se ajusten al tipo del campo, y lo hace a propósito <Cita k='pydantic-doc-models' loc='«Data conversion»' />.</li>
            <li><strong><code>unidad</code> desapareció.</strong> Por defecto, un modelo no protesta si le llegan datos de más: simplemente los ignora <Cita k='pydantic-doc-models' loc='«Extra data»' />.</li>
            <li><strong>El <code>TypeError</code> del final</strong> es una diferencia con la dataclass: al constructor de un modelo los campos se le pasan por nombre <Cita k='pydantic-doc-models' loc='«Validating data»' />. <code>ObservacionTRM(3182.99, ...)</code> no funciona; <code>ObservacionTRM(valor=3182.99, ...)</code> sí.</li>
        </ul>
        <p>Con esto, <code>a_registro</code> sobra. En <code>cap-04</code>, <code>construir_serie</code> del capítulo 3 hace <code>ObservacionTRM.model_validate(f)</code> con cada fila, y <code>serie.py</code> importa el modelo de <code>modelos.py</code>. Las pruebas de la serie no cambiaron.</p>

        <Box type="info" label="La otra forma de escribirlo, la que vas a leer en código ajeno">
            <CodeBlock lang="python" code={CODIGO_FIELD_VIEJO} />
            <p className="mb-0">Hace lo mismo, salvo que solo acepta los nombres de la API, y la vas a encontrar en muchos tutoriales. Este curso usa <code>Annotated</code>, por dos razones de la documentación: con <code>= Field(...)</code> parece que el campo tiene un valor por defecto, aunque en realidad es obligatorio, y la elipsis <code>...</code> no se recomienda porque no se lleva bien con los revisores de tipos <Cita k='pydantic-doc-fields' loc='introducción y «The annotated pattern»' />.</p>
        </Box>

        <h3>¿Qué convierte el modo laxo?</h3>
        <p>Por defecto, Pydantic trabaja en <strong>modo laxo</strong>: si puede convertir un valor al tipo del campo, lo convierte. Para un <code>float</code>, un texto se acepta si es un número válido, con espacios al inicio o al final, o con guiones bajos <Cita k='pydantic-doc-conversion' loc='tabla de float' />.</p>
        <CodeBlock title="predice.py" lang="python" code={CODIGO_PREDICE} />
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: con el modelo de arriba, ¿qué pasa con <code>True</code> y con <code>"3.235,59"</code>?</>}
            opciones={[
                { texto: 'Los dos se rechazan', correcta: false },
                { texto: 'True da 1.0; "3.235,59" se rechaza', correcta: true, justificacion: 'En modo laxo, un booleano se acepta en un campo float, con los valores 0.0 y 1.0 (lo dice la tabla de conversión). "3.235,59", con punto de miles y coma decimal, no es un número válido para Python. Las dos cosas son malas para la TRM: en la sección 5 el modelo las arregla con un validador.' },
                { texto: 'True se rechaza; "3.235,59" da 3235.59', correcta: false },
                { texto: 'Los dos se aceptan y quedan como texto', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_PREDICE} />) }]} />
    </div>
);

/* ------------------------------------------------------------ 3. Modo laxo y modo estricto */

const EstrictoSection = () => (
    <div className="prose-lp">
        <p>Convertir es útil en muchos casos: en parámetros de una URL, en encabezados HTTP o en variables de entorno todo llega como texto. Pero a veces prefieres un error a una conversión. Para eso está el <strong>modo estricto</strong>: Pydantic se vuelve mucho menos permisivo y, casi siempre, solo acepta valores que ya son del tipo del campo; si no, protesta <Cita k='pydantic-doc-strict' loc='introducción' />. Se puede pedir en una sola llamada:</p>
        <CodeBlock title="estricto.py" lang="python" code={CODIGO_ESTRICTO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ESTRICTO} />) }]} />
        <p>En modo estricto, el modelo <strong>rechaza la fila de la propia API</strong>: el valor es un texto, no un <code>float</code>, y las fechas también son texto. Es lo que viste en la semana 2: esta API manda los números como texto. Por eso <code>trm-api</code> trabaja en modo laxo y pone las restricciones donde importan (<code>gt=0</code>, finito, las fechas en orden).</p>
        <p>Un matiz: con JSON, el modo estricto es menos estricto. Las fechas y las horas, por ejemplo, se aceptan como texto aun en modo estricto <Cita k='pydantic-doc-strict' loc='introducción' />. Si lo vas a usar, revisa la tabla de conversiones para tu tipo y tu origen de datos.</p>

        <Ejercicio tipo="E8"><MCQ
            /* fuente-ok: la opción correcta se apoya en el modo estricto por llamada y por campo, citado en esta sección y en la documentación de campos */
            pregunta="Tu proyecto lee la TRM de la API y, desde la semana 6, recibirá observaciones que envía un cliente en JSON. ¿Dónde pones el modo estricto?"
            opciones={[
                { texto: 'En todo el modelo, para que las dos entradas queden igual de protegidas', correcta: false },
                { texto: 'En ninguna parte: convertir siempre es lo más cómodo para quien envía', correcta: false },
                { texto: 'Solo en el campo donde una conversión cambiaría el sentido del dato', correcta: true, justificacion: 'Estricto en todo el modelo rompe la lectura de la API, que manda texto. Laxo en todo deja pasar True como 1.0. Lo razonable es laxo por defecto y estricto o un validador justo donde la conversión engaña. Pydantic admite el modo estricto por llamada, por modelo o por campo.' },
                { texto: 'Solo al leer la API, porque es la fuente menos confiable de las dos', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 4. Un hueco no es un cero */

const FaltantesSection = () => (
    <div className="prose-lp">
        <h3>Obligatorio, opcional y anulable</h3>
        <p>Son tres ideas distintas, y Pydantic las escribe de tres formas:</p>
        <CodeBlock title="faltantes.py" lang="python" code={CODIGO_FALTANTES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_FALTANTES} />) }]} />
        <ul>
            <li><strong>Sin valor por defecto, el campo es obligatorio</strong>; con uno, no lo es <Cita k='pydantic-doc-models' loc='«Basic model usage»' />. <code>nota</code> puede faltar.</li>
            <li><strong><code>float | None</code> no lo vuelve opcional:</strong> dice que el valor puede ser <code>None</code>, pero hay que mandarlo. Por eso <code>Dia(fecha="2026-11-01")</code> da <code>missing</code>.</li>
        </ul>

        <h3>Por qué importa: 0 frente a <code>None</code></h3>
        <p>En la semana 2 viste que la TRM de un sábado rige hasta el lunes o el martes, y que esos días no tienen fila propia. Si alguien los rellena con 0, la media se desploma:</p>
        <SesgoPorCero />
        <p>Un 0 es un dato: dice que la TRM fue cero, y eso nunca pasó. Para el hueco, lo honesto es <code>None</code>, que obliga a quien calcula a decidir qué hacer. Aquí lo correcto ni siquiera es imputar: hay que leer bien el intervalo de vigencia de cada fila, que es la pregunta del capítulo 7.</p>

        <h3><code>None</code> no es <code>NaN</code></h3>
        <CodeBlock title="nan.py" lang="python" code={CODIGO_NAN} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_NAN} />) }]} />
        <p><code>NaN</code> sí es un <code>float</code>, y por eso se cuela en las cuentas: la media con un <code>NaN</code> da <code>NaN</code>, sin error. Además, <code>NaN</code> no es igual a ningún número, ni siquiera a sí mismo; para detectarlo se usa <code>math.isnan()</code>, no <code>==</code> <Cita k='python-doc-math' loc='math.nan' />. <code>None</code> no es un número, y la cuenta falla en voz alta. Fíjate en la primera línea: un <code>float</code> sin restricciones acepta el texto <code>"nan"</code>. Con <code>gt=0</code> el <code>NaN</code> ya no pasa, porque ninguna comparación con <code>NaN</code> es verdadera; el infinito sí pasa, porque es mayor que cero (las dos últimas líneas). Por eso el <code>valor</code> de <code>ObservacionTRM</code> lleva además <code>allow_inf_nan=False</code>.</p>
        <p>La confusión viene de pandas: en una columna de números con tipos de NumPy, el faltante se representa con <code>NaN</code>, y una columna de enteros pasa a ser de <code>float64</code> para poder guardarlo <Cita k='pandas-doc-missing' loc='«Values considered “missing”»' />. Un modelo de Pydantic trabaja del lado de Python, así que ahí verás <code>None</code>.</p>
    </div>
);

/* ------------------------------------------------------------ 5. Validadores y configuración */

const ValidadoresSection = () => (
    <div className="prose-lp">
        <p>Las restricciones de <code>Field</code> cubren lo común: rangos, longitudes, patrones. Para lo demás están los validadores. Este es el modelo completo de <code>cap-04</code>:</p>
        <CodeBlock title="src/modelos.py (trm-api, cap-04)" lang="python" code={CODIGO_MODELO_COMPLETO} />

        <h3>Dos clases de validador de campo</h3>
        <ul>
            <li><strong><code>mode="before"</code></strong> corre antes de que Pydantic convierta y valide, así que recibe el dato crudo, que puede ser cualquier cosa, y tiene que contemplar cada caso <Cita k='pydantic-doc-validators' loc='«Field validators»' />. Es el lugar para limpiar: aquí convierte <code>"3.235,59"</code> en <code>"3235.59"</code> y rechaza los booleanos antes de que el modo laxo los vuelva 1.0.</li>
            <li><strong><code>mode="after"</code></strong>, el modo por defecto, corre después de la validación interna, cuando el valor ya tiene su tipo <Cita k='pydantic-doc-validators' loc='«Field validators»' />. Sirve para reglas sobre un valor que ya es un <code>float</code>.</li>
        </ul>
        <p>Para una regla que mira dos campos a la vez está <strong><code>@model_validator(mode="after")</code></strong>: corre cuando todo el modelo ya se validó, recibe la instancia y tiene que devolverla <Cita k='pydantic-doc-validators' loc='«Model validators»' />. Aquí revisa que <code>desde</code> no sea posterior a <code>hasta</code>. Para avisar de un problema, un validador lanza <code>ValueError</code>, que es lo más común <Cita k='pydantic-doc-validators' loc='«Raising validation errors»' />; Pydantic lo convierte en un error de validación.</p>
        <CodeBlock title="validadores.py" lang="python" code={CODIGO_VALIDADORES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_VALIDADORES} />) }]} />
        <p>Fíjate en el mensaje: tú escribiste <code>"un booleano no es una TRM"</code>, y Pydantic le antepone <code>"Value error, "</code>. Ese texto es el que va a leer quien use tu API, así que conviene que diga qué está mal y con qué dato.</p>

        <TablaTraza
            titulo="Traza: ¿en qué orden corre cada cosa?"
            enunciado={<>Con <code>Traza(valor="3182.99")</code>, completa lo que recibe cada validador. Escribe el valor como lo mostraría <code>repr</code>.</>}
            codigo={CODIGO_TRAZA}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'quien', titulo: 'Qué corre' },
                { clave: 'recibe', titulo: 'Qué recibe' },
            ]}
            ocultas={['recibe']}
            filas={[
                { paso: 1, quien: 'antes (mode="before")', recibe: "'3182.99'" },
                { paso: 2, quien: 'Pydantic: convierte a float y revisa gt=0', recibe: "'3182.99'" },
                { paso: 3, quien: 'despues (mode="after")', recibe: '3182.99' },
                { paso: 4, quien: 'modelo (model_validator)', recibe: '3182.99' },
            ]}
            pista="El validador before ve el dato antes de que nadie lo toque."
        />

        <DetectaError
            titulo="Diagnostica el validador de la coma decimal"
            enunciado={<>Una compañera escribió este validador para aceptar la TRM con formato colombiano. Con <code>"3235,59"</code> funciona, pero con <code>"3.235,59"</code> el modelo responde <code>float_parsing</code>. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                '@field_validator("valor", mode="before")',
                '@classmethod',
                'def coma_decimal(cls, v):',
                '    if isinstance(v, str):',
                '        return v.replace(",", ".")',
                '    return v',
            ]}
            lineaCorrecta={5}
            tipos={[
                'Error de sintaxis: le falta el decorador @staticmethod a la función.',
                'Error de lógica: cambia la coma, pero deja el punto de miles.',
                'Error de tipo: un validador before nunca recibe el dato como texto.',
                'Error de orden: tendría que ser un validador after, no uno before.',
            ]}
            tipoCorrecto={1}
            consecuencias={[
                'La TRM entra como 3.235 pesos, sin ningún aviso ni error en el registro.',
                'Cada fila con punto de miles se rechaza con float_parsing.',
                'El programa se detiene con un TypeError antes de validar ninguna fila.',
                'Las filas con punto de miles se guardan como texto en lugar de número.',
            ]}
            consecuenciaCorrecta={1}
            explicacion={<><code>"3.235,59"</code> pasa a <code>"3.235.59"</code>, que no es un número. Hay que quitar primero los puntos y después cambiar la coma, como hace <code>numero_colombiano</code>, y solo si hay coma: <code>"3182.99"</code>, el formato de la API, no se toca.</>}
            impacto={<>Aun bien escrito, el validador tiene un límite: un texto como <code>"3.235"</code>, sin coma, entra como 3,235 pesos. Ese caso lo detecta una regla de rango, que es el tema del capítulo 7.</>}
        />

        <h3>La configuración del modelo</h3>
        <p><code>model_config = ConfigDict(frozen=True)</code> vuelve inmutable la observación, como en el capítulo 3: asignar a un campo lanza un error de validación <code>frozen_instance</code>. Además, un modelo con <code>frozen</code> tiene <code>__hash__</code> y, como sus campos (un <code>float</code> y dos <code>date</code>) son hashables, las observaciones se pueden guardar en un conjunto <Cita k='pydantic-doc-config' loc='frozen' />. Es lo que muestran las dos últimas líneas de la salida.</p>
        <p>Si el modelo no es inmutable, hay otra cosa que saber: <strong>Pydantic valida al crear el objeto, no al cambiarlo.</strong> <code>validate_assignment</code> está apagado por defecto <Cita k='pydantic-doc-config' loc='validate_assignment' />:</p>
        <CodeBlock title="asignacion.py" lang="python" code={CODIGO_ASIGNACION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ASIGNACION} />) }]} />

        <h3>¿Y si necesitas exactamente dos decimales?</h3>
        <p>Un <code>float</code> no guarda «dos decimales»: guarda el número binario más cercano. Si la regla es de decimales, el tipo es <code>Decimal</code>, que admite la restricción <code>decimal_places</code> <Cita k='pydantic-doc-fields' loc='«Field constraints»' />:</p>
        <CodeBlock title="decimales.py" lang="python" code={CODIGO_DECIMALES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DECIMALES} />) }]} />
        <p>La TRM se publica con dos decimales, pero <code>trm-api</code> la guarda como <code>float</code> porque la usa para calcular rendimientos, no para llevar cuentas. Si tu proyecto maneja dinero que se suma y se cuadra, usa <code>Decimal</code>.</p>
    </div>
);

/* ------------------------------------------------------------ 6. Serializar */

const SerializacionSection = () => (
    <div className="prose-lp">
        <h3>De vuelta: del modelo al JSON</h3>
        <p>En la semana 2, <code>serializar</code> y <code>deserializar</code> escribían a mano la fecha como texto y la reconstruían al leer. El modelo ya sabe hacerlo:</p>
        <CodeBlock title="serializar.py" lang="python" code={CODIGO_SERIALIZAR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SERIALIZAR} />) }]} />
        <ul>
            <li><strong><code>model_dump()</code></strong> devuelve un diccionario de Python; con <code>mode="json"</code>, el diccionario solo lleva tipos que JSON entiende <Cita k='pydantic-doc-serialization' loc='Serializing data, Python mode' />. En la salida de arriba lo ves con las fechas: salen como <code>date</code> y, con <code>mode="json"</code>, como texto.</li>
            <li><strong><code>model_dump_json()</code></strong> va directo a un texto JSON <Cita k='pydantic-doc-serialization' loc='«JSON mode»' />.</li>
            <li><strong><code>model_validate_json()</code></strong> hace el camino inverso: valida un texto JSON sin pasar por <code>json.loads</code>. Pydantic trae su propio lector de JSON <Cita k='pydantic-doc-json' loc='«Json Parsing»' />, y para un cuerpo JSON suele ser más rápido que leerlo primero como diccionario <Cita k='pydantic-doc-models' loc='«Validating data»' />.</li>
        </ul>
        <p>La última línea, <code>True</code>, es la prueba de ida y vuelta: lo que sale vuelve a entrar igual. En <code>cap-04</code>, <code>serializar</code> y <code>deserializar</code> se retiraron, y esa prueba vive en <code>tests/test_modelos.py</code>. Las claves de salida son los nombres de los campos (<code>desde</code>), no los de la API, y el modelo acepta los dos al leer gracias a <code>AliasChoices</code>.</p>

        <h3>El contrato: el esquema JSON</h3>
        <p>Un modelo también describe la forma de sus datos en un formato estándar. <code>model_json_schema()</code> devuelve un diccionario que cumple JSON Schema (borrador 2020-12) y la especificación OpenAPI 3.1.0 <Cita k='pydantic-doc-json-schema' loc='introducción y «Generating JSON Schema»' />:</p>
        <CodeBlock title="esquema.py" lang="python" code={CODIGO_ESQUEMA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ESQUEMA} />) }]} />
        <p>El texto de la documentación de la clase quedó como <code>description</code>, y <code>gt=0</code> quedó como <code>exclusiveMinimum</code>. Esto es lo que vas a ver en la semana 6: FastAPI genera estos esquemas a partir de tus modelos y los usa en la documentación automática de la API <Cita k='fastapi-doc-body' loc='«Results»' />. Lo que escribas en el modelo es lo que tu API promete.</p>

        <OrdenaPasos
            titulo="Ordena la ida y la vuelta"
            enunciado="De la API a un texto JSON y de vuelta a un objeto: ordena lo que hace tu programa."
            lang="python"
            pasos={[
                'filas = FuenteDatosGov().pedir(desde, hasta)',
                'obs = ObservacionTRM.model_validate(filas[0])',
                'texto = obs.model_dump_json()',
                'otra = ObservacionTRM.model_validate_json(texto)',
                'assert otra == obs',
            ]}
            pista="No se puede validar lo que todavía no ha llegado, ni leer un texto que no se ha escrito."
        />
    </div>
);

/* ------------------------------------------------------------ 7. Del ValidationError al 422 */

const ErroresSection = () => (
    <div className="prose-lp">
        <p>Hasta aquí, cuando la validación falla tu programa se detiene. En la semana 6, tus modelos los va a usar FastAPI cuando llegue una petición de alguien a quien no le puedes explicar nada en persona. Esta sección es sobre lo que esa persona va a leer.</p>

        <h3>Un solo error con todos los errores</h3>
        <p>Pydantic lanza una sola excepción, <code>ValidationError</code>, sin importar cuántos errores encuentre, y esa excepción trae todos los errores <Cita k='pydantic-doc-models' loc='«Error handling»' />. Así se ve, armado como lo devolvería una API:</p>
        <CodeBlock title="errores.py" lang="python" code={CODIGO_ERRORES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ERRORES} />) }]} />
        <p>Cada error es un diccionario con estos campos <Cita k='pydantic-doc-error-handling' loc='tabla de ErrorDetails' />:</p>
        <table>
            <thead><tr><th>Campo</th><th>Qué dice</th><th>En la salida</th></tr></thead>
            <tbody>
                <tr><td><code>type</code></td><td>El tipo de error, para que lo lea un programa</td><td><code>float_parsing</code>, <code>missing</code></td></tr>
                <tr><td><code>loc</code></td><td>Dónde está, como una lista; el primer elemento es el campo</td><td><code>["vigenciadesde"]</code></td></tr>
                <tr><td><code>msg</code></td><td>La explicación, para que la lea una persona</td><td><code>Field required</code></td></tr>
                <tr><td><code>input</code></td><td>El valor que se rechazó</td><td><code>"tres mil"</code></td></tr>
                <tr><td><code>ctx</code></td><td>Opcional: los datos para armar el mensaje</td><td><code>{'{'}"error": "input is too short"{'}'}</code></td></tr>
                <tr><td><code>url</code></td><td>Un enlace a la documentación del error</td><td>se omitió con <code>include_url=False</code></td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en <Cita k='pydantic-doc-error-handling' loc='tabla de ErrorDetails' narrativa />; la última columna, de la ejecución</Fuente>
        <p>Un <code>ValueError</code> lanzado en un validador llega con el tipo <code>value_error</code> <Cita k='pydantic-doc-errors' loc='value_error' />, y su texto, con el prefijo <code>"Value error, "</code> en <code>msg</code>, como en el ejemplo de la documentación <Cita k='pydantic-doc-error-handling' loc='ejemplo de la introducción' /> y como viste en la sección 5. Fíjate también en <code>loc</code>: dice <code>vigenciadesde</code>, el nombre con que llegó el dato.</p>

        <h3>Un JSON roto también es un error de validación</h3>
        <CodeBlock title="json_roto.py" lang="python" code={CODIGO_JSON_ROTO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_JSON_ROTO} />) }]} />
        <p>Si el texto no es JSON válido, el tipo de error es <code>json_invalid</code> <Cita k='pydantic-doc-errors' loc='json_invalid' />. ¿Y el código HTTP? En RFC 9110, el 400 es para lo que el servidor percibe como un error del cliente, por ejemplo una sintaxis mal formada <Cita k='fielding2022semantics' loc='§15.5.1' />, y el 422 es para un contenido con sintaxis correcta que el servidor no puede procesar <Cita k='fielding2022semantics' loc='§15.5.21' />. Esa es la semántica general. Lo que hace FastAPI es otra cosa, y conviene verlo:</p>
        <CodeBlock title="fastapi_422.py (adelanto de la semana 6)" lang="python" code={CODIGO_FASTAPI} />
        <Accordion items={[{ titulo: 'Ver salida (FastAPI 0.165.2)', contenido: (<CodeBlock lang="text" code={SALIDA_FASTAPI} />) }]} />
        <p>FastAPI responde <strong>422 en los dos casos</strong>, también con el JSON roto (<code>json_invalid</code>). Cuando una petición trae datos no válidos, lanza internamente un <code>RequestValidationError</code> que ya tiene su manejador por defecto <Cita k='fastapi-doc-errors' loc='«Override request validation exceptions»' />, y ese manejador se puede reemplazar si tu API necesita otra respuesta. Fíjate en que cada <code>loc</code> empieza con <code>"body"</code>: el error está en el cuerpo de la petición.</p>
        <FlujoValidacion422 />

        <Emparejamiento
            titulo="¿Qué dato provoca cada error?"
            enunciado="Relaciona cada tipo de error con el dato que lo provoca en ObservacionTRM."
            lang="text"
            etiquetaIzq="type"
            etiquetaDer="Dato que llegó"
            izquierda={['float_parsing', 'greater_than', 'missing', 'json_invalid', 'value_error']}
            derecha={[
                'Un texto que termina sin cerrar la llave',
                'Una vigencia que empieza después de terminar',
                '"tres mil" como valor',
                'Una fila sin vigenciahasta',
                '"0" como valor',
            ]}
            solucion={[2, 4, 3, 0, 1]}
        />

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>En la salida de <code>errores.py</code>, el tercer error tiene <code>"loc": ["hasta"]</code> y <code>"type": "missing"</code>, y su <code>input</code> es el diccionario entero. ¿Qué te dice?</>}
            opciones={[
                { texto: 'Que hasta llegó, pero con un valor vacío o nulo', correcta: false },
                { texto: 'Que el campo hasta no llegó con ninguno de sus nombres', correcta: true, justificacion: 'missing significa que el campo no vino: ni hasta ni vigenciahasta. Como no hay un valor que mostrar, input trae lo que sí llegó. Así, quien recibe el error sabe qué faltó y qué mandó. Lo comprobamos ejecutándolo.' },
                { texto: 'Que el campo hasta trae una fecha escrita en otro formato', correcta: false },
                { texto: 'Que el modelo no reconoce el nombre de la API, vigenciahasta', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 8. El reto */

const PracticaSection = () => (
    <div className="prose-lp">
        <p>Esta es la práctica de la semana: los modelos de entrada y salida de tu proyecto, con cada tipo de error provocado a propósito. Al terminar, tu proyecto valida sus datos con Pydantic y tiene listo el contrato que la semana 6 convertirá en una API.</p>
        <Ejercicio tipo="E8"><Reto
            titulo="Los modelos de tu proyecto"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero.</li>
                    <li>Tus pruebas provocan, y comprueban por su <code>type</code>, al menos cinco errores distintos, entre ellos <code>missing</code>, <code>json_invalid</code> y un <code>value_error</code> tuyo.</li>
                    <li>La fila cruda de tu fuente entra con <code>model_validate</code>, sin una función de conversión a mano.</li>
                    <li>La ida y vuelta con <code>model_dump_json</code> y <code>model_validate_json</code> devuelve el mismo objeto.</li>
                    <li><code>mypy src</code> no encuentra errores y <code>pydantic</code> está fijado en <code>requirements.txt</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En el repositorio de tu proyecto, crea <code>src/modelos.py</code> con el <strong>modelo de entrada</strong>: la observación de tu fuente de datos como <code>BaseModel</code>, con <code>Annotated</code>, alias para los nombres de campo de la fuente, un validador <code>before</code> para el formato con que llega algún dato y un <code>model_validator</code> para una regla entre dos campos.</li>
                <li>En el mismo archivo, un <strong>modelo de salida</strong>: lo que tu API devolverá en la semana 6, por ejemplo un resumen de la serie con el número de observaciones, las fechas y la media.</li>
                <li>Reemplaza tu función de conversión de la semana 2 por <code>model_validate</code>, y la de serialización por <code>model_dump_json</code>.</li>
                <li>En <code>tests/test_modelos.py</code>, una prueba por cada tipo de error, la prueba de ida y vuelta y una que revise lo que pide <code>model_json_schema()</code>.</li>
                <li>Haz commits con sentido y súbelos.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace al repositorio. Si te atascas, compara con la etiqueta <code>cap-04</code> de <code>trm-api</code>, sobre todo <code>tests/test_modelos.py</code>, pero escribe tu versión.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 9. Consulta: DataFrames */

const DataFramesSection = () => (
    <div className="prose-lp">
        <p>Material de consulta. En ciencia de datos los datos suelen llegar en un DataFrame, no fila por fila. Hay dos formas sencillas de validarlo con el mismo modelo:</p>
        <CodeBlock title="dataframes.py" lang="python" code={CODIGO_DATAFRAMES} />
        <Accordion items={[{ titulo: 'Ver salida (2026-12-08, Apple M4 Pro, Python 3.14.4, pandas 3.1.2, pydantic 2.14.4)', contenido: (<CodeBlock lang="text" code={SALIDA_DATAFRAMES} />) }]} />
        <ul>
            <li><strong>Fila por fila, con <code>try</code>:</strong> separa las filas buenas de las malas y te dice en cuál falló. Sirve para descartar lo malo y seguir.</li>
            <li><strong>Todo de una vez, con <code>TypeAdapter</code>:</strong> sirve para validar un tipo que no es un modelo, como <code>list[ObservacionTRM]</code> <Cita k='pydantic-doc-type-adapter' loc='introducción' />. Si una fila falla, falla la lista, y el <code>loc</code> empieza con el número de la fila: <code>(3, 'valor')</code>.</li>
        </ul>
        <p>Para recorrer las filas, usa <code>df.to_dict("records")</code> y no <code>iterrows()</code>. <code>iterrows()</code> convierte cada fila en una <code>Series</code>, lo que puede cambiar los tipos y cuesta tiempo, y recorrer objetos de pandas suele ser lento <Cita k='pandas-doc-basics' loc='«Iteration»' />. En esta máquina, con 20 000 filas, <code>to_dict</code> fue unas siete veces más rápido; la cifra cambia con el equipo y las versiones, así que mídela en el tuyo.</p>
        <p>Si tus datos son de verdad grandes, el camino es otro: validar columnas enteras, no filas. Hay librerías hechas para eso; en la síntesis queda un enlace para practicar.</p>
    </div>
);

/* ------------------------------------------------------------ 10. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Entrar', desc: 'model_validate: la fila cruda, con alias y conversión' },
            { num: 2, title: 'Validar', desc: 'Restricciones, validadores y frozen' },
            { num: 3, title: 'Salir', desc: 'model_dump_json y el esquema JSON' },
            { num: 4, title: 'Fallar bien', desc: 'Un ValidationError con todos los errores' },
        ]} />

        <h3>Puente al capítulo 5</h3>
        <p>Tu modelo ya sabe recibir un dato, revisarlo y explicar qué está mal. Lo que falta es alguien que le mande datos: un servicio que escuche peticiones. En la semana 5, <code>trm-api</code> tiene su primer servicio web (<code>GET /trm/ultima</code>, <code>GET /trm?desde&amp;hasta</code>), y cada respuesta sale de un <code>ObservacionTRM</code>.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: '¿Qué hace model_validate con la fila {"valor": "3182.99", "unidad": "COP", ...} de la API?',
                opciones: [
                    { texto: 'La rechaza: el valor es texto y unidad sobra.', correcta: false },
                    { texto: 'Convierte el valor a float e ignora unidad.', correcta: true },
                    { texto: 'Guarda el valor como texto y también unidad.', correcta: false },
                    { texto: 'Convierte el valor y agrega unidad al modelo.', correcta: false },
                ],
                justificacion: 'En modo laxo, el texto "3182.99" se convierte al float del campo, y un modelo ignora por defecto los datos que no son campos suyos.',
            },
            {
                pregunta: 'Un validador con mode="before" sobre valor recibe...',
                opciones: [
                    { texto: 'el valor ya convertido a float.', correcta: false },
                    { texto: 'el dato tal como llegó.', correcta: true },
                    { texto: 'la instancia completa del modelo.', correcta: false },
                    { texto: 'la lista de errores encontrados.', correcta: false },
                ],
                justificacion: 'before corre antes de la conversión y la validación de Pydantic, así que ve el dato crudo, que puede ser de cualquier tipo. after recibe el valor ya validado; un model_validator after recibe la instancia.',
            },
            {
                pregunta: 'Cambias obs.valor = "tres mil" en un modelo sin frozen ni validate_assignment. ¿Qué pasa?',
                opciones: [
                    { texto: 'Un ValidationError de tipo float_parsing.', correcta: false },
                    { texto: 'Se guarda el texto sin ningún error.', correcta: true },
                    { texto: 'Un TypeError, porque valor es un float.', correcta: false },
                    { texto: 'Se convierte a NaN y se guarda.', correcta: false },
                ],
                justificacion: 'Pydantic valida al crear el modelo. validate_assignment está apagado por defecto, así que una asignación posterior no se revisa.',
            },
            {
                pregunta: '¿Qué responde FastAPI 0.165.2 si el cuerpo de la petición no es JSON válido?',
                opciones: [
                    { texto: '400, porque la sintaxis está mal formada.', correcta: false },
                    { texto: '500, porque el servidor no pudo leer.', correcta: false },
                    { texto: '422, con un error de tipo json_invalid.', correcta: true },
                    { texto: '415, porque el contenido no es JSON.', correcta: false },
                ],
                justificacion: 'Lo ejecutamos en la sección 7: FastAPI trata el JSON roto como un error de validación de la petición y responde 422 con type json_invalid. El 400 es la semántica general de HTTP que vimos en esa sección, no lo que hace este marco por defecto.',
            },
            {
                pregunta: '¿Por qué ObservacionTRM lleva allow_inf_nan=False en valor?',
                opciones: [
                    { texto: 'Porque gt=0 deja pasar el texto "nan".', correcta: false },
                    { texto: 'Para que "inf" no entre: gt=0 lo deja.', correcta: true },
                    { texto: 'Porque un float de Python no puede ser NaN.', correcta: false },
                    { texto: 'Para que pandas no convierta None en NaN.', correcta: false },
                ],
                justificacion: 'Con gt=0 el texto "nan" ya se rechaza, porque ninguna comparación con NaN es verdadera. Pero "inf" es mayor que 0 y pasa. allow_inf_nan=False rechaza los dos con finite_number.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://pydantic.dev/docs/validation/latest/concepts/models/" target="_blank" rel="noopener">La documentación de Pydantic, empezando por «Models»</a>, con sus ejemplos.</li>
            <li><a href="https://pandera.readthedocs.io/" target="_blank" rel="noopener">Pandera</a>, para validar un DataFrame por columnas.</li>
            <li>Tres artículos de divulgación de <em>Towards Data Science</em> que traía la versión anterior de este capítulo, útiles como repaso; no respaldan nada de lo que dice el texto: <a href="https://towardsdatascience.com/validations-in-pydantic-v2-15bcbb39a98b/" target="_blank" rel="noopener"><em>Validations in Pydantic V2</em></a>, <a href="https://towardsdatascience.com/pydantic-performance-4-tips-on-how-to-validate-large-amounts-of-data-efficiently/" target="_blank" rel="noopener"><em>Pydantic Performance: 4 Tips on How to Validate Large Amounts of Data Efficiently</em></a> y <a href="https://towardsdatascience.com/how-to-easily-validate-your-data-with-pandera-a9cd22c515a5/" target="_blank" rel="noopener"><em>How to Easily Validate Your Data with Pandera</em></a>.</li>
        </ul>

        <Referencias />
    </div>
);
