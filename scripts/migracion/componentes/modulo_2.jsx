/* Capítulo 2 — «Serialización y el protocolo HTTP», reescrito a mano (2026-12-03).
 *
 * Sustituye a las lecciones que convertir_datos.py sacaba de `heredado/2_…html`.
 * Sale del plan PLAN_TAREA_CAPITULO_02_CONTENIDO.md (C2-A a C2-I, aprobado por el
 * docente el 2026-12-03), de la línea base del vault y de D10 (caso `trm-api`).
 *
 * Reglas de esta reescritura:
 *  · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4 y
 *    requests 2.34.2 el 2026-12-03, contra la API real o contra la muestra
 *    congelada de noviembre de 2026 (trm-api, etiqueta cap-02). Las consultas
 *    usan un rango de fechas fijo para que la salida sea reproducible.
 *  · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
 *    Vault/Afirmaciones (privado) y su fila en _fuentes/afirmaciones/02.yaml.
 *  · Tuteo (C1-H). Funciones, no clases: las clases llegan en el capítulo 3 (C2-B).
 */

const CODIGO_MATCH_TRM = `def clasificar_registro(registro: object) -> str:
    """El clasificador de la semana 1, sin cambios."""
    match registro:
        case {"ticker": str(ticker), "precio": int() | float() as precio} if precio > 0:
            return f"válido: {ticker} a {precio}"
        case {"ticker": str(), "precio": _}:
            return "precio no válido"
        case {"ticker": str()}:
            return "falta el precio"
        case _:
            return "estructura desconocida"


fila = {"valor": "3182.99", "unidad": "COP",
        "vigenciadesde": "2026-10-31T00:00:00.000", "vigenciahasta": "2026-11-03T00:00:00.000"}
print(clasificar_registro({"ticker": "USDCOP", "precio": fila["valor"]}))
print(clasificar_registro({"ticker": "USDCOP", "precio": float(fila["valor"])}))`;

const SALIDA_MATCH_TRM = `precio no válido
válido: USDCOP a 3182.99`;

const CODIGO_PRIMERA = `import requests

URL = "https://www.datos.gov.co/resource/32sa-8pi3.json"
params = {
    "$where": "vigenciahasta >= '2026-11-01' AND vigenciadesde <= '2026-11-30'",
    "$order": "vigenciadesde",
}
respuesta = requests.get(URL, params=params, timeout=10)

print(respuesta.status_code)
print(respuesta.headers["Content-Type"])
print(respuesta.url)
filas = respuesta.json()
print(type(filas).__name__, len(filas))
print(filas[0])
print(type(filas[0]["valor"]).__name__)`;

const SALIDA_PRIMERA = `200
application/json;charset=utf-8
https://www.datos.gov.co/resource/32sa-8pi3.json?%24where=vigenciahasta+%3E%3D+%272026-11-01%27+AND+vigenciadesde+%3C%3D+%272026-11-30%27&%24order=vigenciadesde
list 17
{'valor': '3182.99', 'unidad': 'COP', 'vigenciadesde': '2026-10-31T00:00:00.000', 'vigenciahasta': '2026-11-03T00:00:00.000'}
str`;

const CODIGO_ERRORES = `import requests

URL = "https://www.datos.gov.co/resource/32sa-8pi3.json"
pruebas = [
    ("columna que no existe", "GET", URL, {"$where": "precio > 0"}),
    ("$limit que no es número", "GET", URL, {"$limit": "diez"}),
    ("conjunto que no existe", "GET", "https://www.datos.gov.co/resource/xxxx-xxxx.json", {}),
    ("POST al conjunto", "POST", URL, {}),
]
for nombre, metodo, url, params in pruebas:
    r = requests.request(metodo, url, params=params, timeout=10)
    print(f"{r.status_code}  {nombre}")`;

const SALIDA_ERRORES = `400  columna que no existe
400  $limit que no es número
404  conjunto que no existe
403  POST al conjunto`;

const CODIGO_FUENTE = `"""La fuente de datos: la TRM en datos.gov.co (conjunto 32sa-8pi3, CC BY-SA 4.0)."""
import json
import math
from datetime import date

import requests

URL_TRM = "https://www.datos.gov.co/resource/32sa-8pi3.json"


def pedir_trm(desde: date, hasta: date, timeout: float = 10.0) -> list[dict]:
    """Filas de la TRM vigentes algún día entre \`desde\` y \`hasta\`, tal como llegan (texto)."""
    params = {
        "$where": f"vigenciahasta >= '{desde.isoformat()}' AND vigenciadesde <= '{hasta.isoformat()}'",
        "$order": "vigenciadesde",
    }
    respuesta = requests.get(URL_TRM, params=params, headers={"Accept": "application/json"}, timeout=timeout)
    respuesta.raise_for_status()  # 4xx o 5xx: requests.HTTPError, nunca una lista vacía
    return respuesta.json()


def a_registro(fila: dict) -> dict:
    """Convierte una fila de la API en un registro con tipos de Python, o lanza ValueError."""
    try:
        texto = fila["valor"]
        desde = date.fromisoformat(fila["vigenciadesde"][:10])
        hasta = date.fromisoformat(fila["vigenciahasta"][:10])
    except KeyError as falta:
        raise ValueError(f"falta el campo {falta}") from None
    except (TypeError, ValueError):
        raise ValueError(f"fecha no válida en {fila!r}") from None
    if not isinstance(texto, (str, int, float)) or isinstance(texto, bool):
        raise ValueError(f"valor no válido {texto!r}")
    try:
        valor = float(texto)
    except ValueError:
        raise ValueError(f"valor no numérico {texto!r}") from None
    if not math.isfinite(valor) or valor <= 0:
        raise ValueError(f"valor fuera de rango {texto!r}")
    if desde > hasta:
        raise ValueError(f"vigencia invertida: {desde} > {hasta}")
    return {"valor": valor, "desde": desde, "hasta": hasta}`;

const CODIGO_USAR_FUENTE = `import json
from fuente import a_registro

with open("trm_2026_11.json", encoding="utf-8") as f:
    filas = json.load(f)

registros = [a_registro(fila) for fila in filas]
print(len(registros), "registros")
print(registros[0])

malas = [
    {"vigenciadesde": "2026-11-04T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"},
    {"valor": "3.235,59", "vigenciadesde": "2026-11-04T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"},
    {"valor": "0", "vigenciadesde": "2026-11-04T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"},
    {"valor": "3235.59", "vigenciadesde": "2026-11-05T00:00:00.000", "vigenciahasta": "2026-11-04T00:00:00.000"},
]
for fila in malas:
    try:
        a_registro(fila)
    except ValueError as error:
        print("Rechazada:", error)`;

const SALIDA_USAR_FUENTE = `17 registros
{'valor': 3182.99, 'desde': datetime.date(2026, 10, 31), 'hasta': datetime.date(2026, 11, 3)}
Rechazada: falta el campo 'valor'
Rechazada: valor no numérico '3.235,59'
Rechazada: valor fuera de rango '0'
Rechazada: vigencia invertida: 2026-11-05 > 2026-11-04`;

const CODIGO_CEROS = `import json
from datetime import date, timedelta
from fuente import a_registro

with open("trm_2026_11.json", encoding="utf-8") as f:
    registros = [a_registro(fila) for fila in json.load(f)]

# La TRM de cada día de noviembre, según el intervalo de vigencia de cada fila
dias = [date(2026, 11, 1) + timedelta(d) for d in range(30)]
vigente = {d: r["valor"] for r in registros for d in dias if r["desde"] <= d <= r["hasta"]}
print(len(vigente), "días con TRM vigente")

# Error frecuente: tomar solo las fechas de inicio y rellenar el resto con 0
inicio = {r["desde"]: r["valor"] for r in registros}
con_ceros = [inicio.get(d, 0.0) for d in dias]
print(sum(1 for v in con_ceros if v == 0.0), "días quedan en 0")
print(f"media con vigencias: {sum(vigente.values()) / len(vigente):,.2f}")
print(f"media con ceros:     {sum(con_ceros) / len(con_ceros):,.2f}")`;

const SALIDA_CEROS = `30 días con TRM vigente
14 días quedan en 0
media con vigencias: 3,355.76
media con ceros:     1,794.98`;

const CODIGO_JSON = `import json
from datetime import date

registro = {"valor": 3182.99, "desde": date(2026, 10, 31), "hasta": date(2026, 11, 3)}
try:
    json.dumps(registro)
except TypeError as error:
    print("TypeError:", error)

texto = json.dumps({"valor": 3182.99, "desde": "2026-10-31", "rango": (1, 2), 7: "siete"})
print(texto)
print(json.loads(texto))`;

const SALIDA_JSON = `TypeError: Object of type date is not JSON serializable
{"valor": 3182.99, "desde": "2026-10-31", "rango": [1, 2], "7": "siete"}
{'valor': 3182.99, 'desde': '2026-10-31', 'rango': [1, 2], '7': 'siete'}`;

const CODIGO_SERIALIZAR = `def serializar(registros: list[dict]) -> str:
    """Registros a texto JSON. Las fechas viajan como texto ISO 8601."""
    return json.dumps(
        [{"valor": r["valor"], "desde": r["desde"].isoformat(), "hasta": r["hasta"].isoformat()} for r in registros],
        ensure_ascii=False,
    )


def deserializar(texto: str) -> list[dict]:
    """Texto JSON a registros, reconstruyendo las fechas."""
    return [
        {"valor": float(r["valor"]), "desde": date.fromisoformat(r["desde"]), "hasta": date.fromisoformat(r["hasta"])}
        for r in json.loads(texto)
    ]`;

const CODIGO_PICKLE = `import pickle
from datetime import date

registro = {"valor": 3182.99, "desde": date(2026, 10, 31)}
datos = pickle.dumps(registro)
print(pickle.DEFAULT_PROTOCOL, datos[:2])
print(pickle.loads(datos) == registro)

try:
    pickle.dumps(lambda x: x * 2)
except (pickle.PicklingError, AttributeError) as error:
    print(type(error).__name__)`;

const SALIDA_PICKLE = `5 b'\\x80\\x05'
True
PicklingError`;

const CODIGO_PRUEBA = `"""Pruebas de la fuente. Ninguna usa la red: requests.get se sustituye por una respuesta falsa."""
import json
import pathlib
from datetime import date

import pytest
import requests

import fuente

MUESTRA = pathlib.Path(__file__).parent / "datos" / "trm_2026_11.json"


class RespuestaFalsa:
    def __init__(self, cuerpo, estado=200):
        self.cuerpo, self.status_code = cuerpo, estado

    def json(self):
        return self.cuerpo

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"{self.status_code}")


def test_pedir_trm_no_esconde_un_error(monkeypatch):
    monkeypatch.setattr(fuente.requests, "get", lambda *a, **k: RespuestaFalsa({"code": "dataset.missing"}, 404))
    with pytest.raises(requests.HTTPError):
        fuente.pedir_trm(date(2026, 11, 1), date(2026, 11, 30))


def test_a_registro_sobre_la_muestra():
    filas = json.loads(MUESTRA.read_text(encoding="utf-8"))
    registros = [fuente.a_registro(f) for f in filas]
    assert len(registros) == 17
    assert registros[0] == {"valor": 3182.99, "desde": date(2026, 10, 31), "hasta": date(2026, 11, 3)}`;

const CODIGO_FUNCIONES = `def rendimiento(anterior: float, actual: float) -> float:
    """Rendimiento simple entre dos valores consecutivos."""
    return actual / anterior - 1


def en_rango(valor: float, minimo: float = 0.0, maximo: float = float("inf")) -> bool:
    """¿Está el valor dentro del rango? Los límites tienen valor por defecto."""
    return minimo < valor < maximo


print(round(rendimiento(3182.99, 3235.59), 4))
print(en_rango(3235.59), en_rango(0.0), en_rango(5000.0, maximo=4000.0))`;

const SALIDA_FUNCIONES = `0.0165
True False False`;

/* ------------------------------------------------------------ Figuras */

const FiguraAnatomia = () => {
    const peticion = [
        { t: 'GET /resource/32sa-8pi3.json?… HTTP/1.1', c: '#3D008D', b: true },
        { t: 'Host: www.datos.gov.co' },
        { t: 'User-Agent: curl/8.7.1' },
        { t: 'Accept: application/json' },
        { t: '(línea vacía; este GET no envía contenido)', c: '#6b7280' },
    ];
    const respuesta = [
        { t: 'HTTP/1.1 200 OK', c: '#3D008D', b: true },
        { t: 'Content-Type: application/json;charset=utf-8' },
        { t: 'X-SODA2-Types: ["number","text",…]' },
        { t: 'Last-Modified: Wed, 02 Dec 2026 23:05:46 GMT' },
        { t: '(línea vacía)', c: '#6b7280' },
        { t: '[{"valor":"3235.59","unidad":"COP",…}]', c: '#B45309', b: true },
    ];
    const caja = (x, titulo, filas, alto) => (
        <g>
            <text x={x} y="20" fontSize="13" fontWeight="700" fill="#111827">{titulo}</text>
            <rect x={x} y="30" width="330" height={alto} rx="8" fill="#F9FAFB" stroke="#6b7280" />
            {filas.map((f, i) => (
                <text key={i} x={x + 10} y={54 + i * 24} fontSize="11.5" fontFamily="monospace" fill={f.c || '#111827'} fontWeight={f.b ? 700 : 400}>{f.t}</text>
            ))}
        </g>
    );
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 700 250" className="w-full h-auto" style={{ minWidth: 600 }} role="img"
                aria-label="A la izquierda, la petición: la línea con el método GET, la ruta y la versión; los encabezados Host, User-Agent y Accept; una línea vacía. A la derecha, la respuesta: la línea de estado 200 OK; los encabezados Content-Type, X-SODA2-Types y Last-Modified; una línea vacía y el contenido JSON, donde valor llega entre comillas.">
                {caja(10, 'Petición (lo que envías)', peticion, 140)}
                {caja(360, 'Respuesta (lo que recibes)', respuesta, 164)}
                <text x="20" y="200" fontSize="11" fill="#3D008D">① línea de petición: método, ruta y versión</text>
                <text x="20" y="216" fontSize="11" fill="#374151">② encabezados: nombre: valor, uno por línea</text>
                <text x="370" y="226" fontSize="11" fill="#3D008D">① línea de estado: versión, código y frase</text>
                <text x="370" y="242" fontSize="11" fill="#B45309">③ contenido: el JSON, con el número como texto</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Una petición real a la TRM y su respuesta, capturadas con <code>curl -v</code> el 2026-12-03 (se omiten algunos encabezados). El encabezado <code>X-SODA2-Types</code> declara <code>valor</code> como número; el contenido lo trae entre comillas.</figcaption>
            <Fuente propia>con datos de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa /></Fuente>
        </figure>
    );
};

const FiguraViaje = () => {
    const pasos = [
        { x: 10, t1: 'Texto JSON', t2: '"valor": "3182.99"', c: '#F3F4F6' },
        { x: 180, t1: 'dict de Python', t2: "'valor': '3182.99'", c: '#EDE9FE' },
        { x: 350, t1: 'registro', t2: 'float y date', c: '#DDD6FE' },
        { x: 520, t1: 'Texto JSON', t2: '"desde": "2026-10-31"', c: '#F3F4F6' },
    ];
    const flechas = [
        { a: 160, b: 178, t: 'json()' },
        { a: 330, b: 348, t: 'a_registro()' },
        { a: 500, b: 518, t: 'serializar()' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 680 170" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label="Cuatro cajas en fila. El texto JSON que llega de la API se convierte con json() en un diccionario de Python donde valor sigue siendo texto; a_registro lo convierte en un registro con un float y fechas; serializar lo vuelve texto JSON, donde las fechas viajan como texto.">
                <defs>
                    <marker id="flecha-viaje" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                    </marker>
                </defs>
                {pasos.map(p => (
                    <g key={p.x}>
                        <rect x={p.x} y="40" width="150" height="62" rx="8" fill={p.c} stroke="#3D008D" />
                        <text x={p.x + 75} y="64" fontSize="13" textAnchor="middle" fill="#111827" fontWeight="700">{p.t1}</text>
                        <text x={p.x + 75} y="84" fontSize="10.5" textAnchor="middle" fill="#374151" fontFamily="monospace">{p.t2}</text>
                    </g>
                ))}
                {flechas.map(f => (
                    <g key={f.t}>
                        <line x1={f.a} y1="71" x2={f.b} y2="71" stroke="#3D008D" strokeWidth="2" markerEnd="url(#flecha-viaje)" />
                        <text x={(f.a + f.b) / 2} y="28" fontSize="11" textAnchor="middle" fill="#3D008D" fontWeight="700" fontFamily="monospace">{f.t}</text>
                    </g>
                ))}
                <text x="255" y="126" fontSize="11" textAnchor="middle" fill="#B45309">aquí el número sigue siendo texto</text>
                <text x="595" y="126" fontSize="11" textAnchor="middle" fill="#B45309">aquí la fecha vuelve a ser texto</text>
                <text x="340" y="156" fontSize="11" textAnchor="middle" fill="#4b5563">JSON solo conoce objetos, arreglos, números, cadenas, true, false y null: lo demás viaja como texto.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. El viaje de un dato de la TRM. Los tipos de Python (el <code>float</code>, la <code>date</code>) solo existen en tu programa; en el cable todo es texto.</figcaption>
            <Fuente propia>con base en <Cita k='bray2017json' loc='§3' narrativa /></Fuente>
        </figure>
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="La primera respuesta real rompe un supuesto">
            <p>En la semana 1 escribiste un clasificador que aceptaba un registro si su precio era un número positivo. Hoy le haces a una API de verdad tu primera petición, y lo primero que descubres es que el número <strong>llega como texto</strong>: <code>"3182.99"</code>, entre comillas. Tu clasificador lo rechaza.</p>
            <p>Ese es el tema de la semana: lo que pasa entre una máquina que pide datos y otra que los sirve. Cómo se pide (<strong>HTTP</strong>), qué se recibe (<strong>JSON</strong>), cómo se convierte en tipos de Python sin perder ni inventar nada y qué hacer cuando la respuesta es un error.</p>
            <p>La API es la de la <strong>Tasa Representativa del Mercado (TRM)</strong> peso-dólar que publica la Superintendencia Financiera en datos.gov.co, con licencia CC BY-SA 4.0 <Cita k='sfc-trm-datos' loc='metadatos del conjunto' />. Es el caso que recorre el curso: el repositorio <code>trm-api</code> crece un paso por semana, y hoy le toca su primera petición.</p>
        </Motivacion>

        <h3>Cómo se usa este material en la sesión</h3>
        <p>Semana 2 · sesión de 4 h · 60 min de exposición y 180 min de práctica guiada.</p>
        <table>
            <thead><tr><th>Momento</th><th>Tiempo</th><th>Qué se hace</th></tr></thead>
            <tbody>
                <tr><td>Exposición</td><td>60 min</td><td><ul>
                    <li>La primera petición y la anatomía de un mensaje HTTP (sección 2)</li>
                    <li>Métodos y códigos de estado (sección 3)</li>
                    <li>Del texto a los tipos: validar a mano (sección 4)</li>
                    <li>JSON frente a pickle (sección 5)</li>
                </ul></td></tr>
                <tr><td>Práctica guiada</td><td>180 min</td><td><ul>
                    <li>El reto de la sección 7: la fuente de la TRM en tu proyecto, validada a mano y probada sin red</li>
                    <li>Los ejercicios de cada sección</li>
                </ul></td></tr>
                <tr><td>Material de consulta fuera de sesión</td><td>—</td><td><ul>
                    <li>La sección 6 (dependencias), que continúa la semana 1</li>
                    <li>El repaso de funciones de la sección 8, para quien lo necesite</li>
                    <li>Las lecturas de la síntesis</li>
                </ul></td></tr>
            </tbody>
        </table>
        <Fuente propia>según el syllabus del curso (60 min de exposición y 180 de práctica)</Fuente>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">El enlace al repositorio de tu proyecto con lo que pide el reto de la sección 7. En el trabajo autónomo, prueba la conexión a la fuente de datos de tu proyecto: una petición, la respuesta guardada en JSON y una tabla de sus campos con el tipo con que llegan.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. La primera petición */

const PeticionSection = () => (
    <div className="prose-lp">
        <h3>El supuesto que se rompe</h3>
        <p>Así llega la primera fila de noviembre de 2026. Pásala, tal cual, por el clasificador de la semana 1:</p>
        <CodeBlock title="supuesto.py" lang="python" code={CODIGO_MATCH_TRM} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_MATCH_TRM} />) }]} />
        <p>El patrón <code>int() | float()</code> no encaja con una cadena, así que el dato bueno sale como «precio no válido». No es un descuido: es una decisión documentada de esta plataforma. Como sus números pueden ser más grandes o más precisos de lo que admite un lector de JSON, varios de sus formatos, JSON entre ellos, los envían como cadena <Cita k='socrata-doc-number' loc='«Number Datatype»' />. Convertir ese texto en un número es trabajo tuyo, y es el de la sección 4.</p>

        <h3>La petición, con requests</h3>
        <CodeBlock title="primera_peticion.py" lang="python" code={CODIGO_PRIMERA} />
        <Accordion items={[{ titulo: 'Ver salida (ejecutada el 2026-12-03)', contenido: (<CodeBlock lang="text" code={SALIDA_PRIMERA} />) }]} />
        <p>Cuatro detalles de este bloque vuelven en todo el curso:</p>
        <ul>
            <li><strong><code>params</code> arma la URL por ti.</strong> Le das un diccionario y requests lo convierte en la cadena de consulta que va después del <code>?</code> <Cita k='requests-doc-quickstart' loc='«Passing Parameters In URLs»' />. Mira en la salida cómo escapó los espacios, las comillas y el <code>$</code>.</li>
            <li><strong><code>$where</code> filtra filas</strong>: es un parámetro de consulta de esta API <Cita k='socrata-doc-where' loc='«The WHERE Clause»' />; <code>$order</code> las ordena, como se ve en la salida. Sin <code>$limit</code>, devuelve como máximo 1000 filas por petición <Cita k='socrata-doc-limit' loc='«The LIMIT Clause»' />; para series largas hay que paginar.</li>
            <li><strong><code>timeout=10</code> no es opcional.</strong> Sin él, un programa puede quedarse esperando indefinidamente a un servidor que no responde <Cita k='requests-doc-quickstart' loc='«Timeouts»' />.</li>
            <li><strong><code>respuesta.json()</code></strong> convierte el contenido JSON en objetos de Python <Cita k='requests-doc-quickstart' loc='«JSON Response Content»' />: aquí, una lista de 17 diccionarios. Los valores siguen siendo texto.</li>
        </ul>

        <Box type="warn" label="¿Por qué 17 filas y no 30?">
            <p className="mb-0">Cada fila de la TRM es un <strong>intervalo de vigencia</strong>, no un día: la del sábado 31 de octubre vale hasta el martes 3 de noviembre. Por eso el filtro pide las filas cuya vigencia <em>toca</em> noviembre (<code>vigenciahasta &gt;= '2026-11-01' AND vigenciadesde &lt;= '2026-11-30'</code>). Si filtraras solo por <code>vigenciadesde</code> en noviembre, perderías la TRM que rigió del 1 al 3.</p>
        </Box>

        <h3>Lo mismo, sin Python</h3>
        <p>Una petición HTTP no es cosa de requests: es texto que viaja. Con <code>curl -v</code> la ves entera, lo que envías y lo que recibes:</p>
        <CodeBlock lang="shell" title="curl -v (salida real, recortada)" code={`$ curl -v -G "https://www.datos.gov.co/resource/32sa-8pi3.json" \\
    --data-urlencode "\\$where=vigenciadesde = '2026-11-04'" -H "Accept: application/json"
> GET /resource/32sa-8pi3.json?$where=vigenciadesde+%3d+%272026-11-04%27 HTTP/1.1
> Host: www.datos.gov.co
> User-Agent: curl/8.7.1
> Accept: application/json
>
< HTTP/1.1 200 OK
< Content-Type: application/json;charset=utf-8
< X-SODA2-Fields: ["valor","unidad","vigenciadesde","vigenciahasta"]
< X-SODA2-Types: ["number","text","floating_timestamp","floating_timestamp"]
< Last-Modified: Wed, 02 Dec 2026 23:05:46 GMT
<
[{"valor":"3235.59","unidad":"COP","vigenciadesde":"2026-11-04T00:00:00.000","vigenciahasta":"2026-11-04T00:00:00.000"}]`} />
        <FiguraAnatomia />
        <p>Las líneas con <code>&gt;</code> son la petición; las que tienen <code>&lt;</code>, la respuesta. Las dos tienen la misma forma: una primera línea, encabezados y, separado por una línea vacía, el contenido.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Cambias el filtro por <code>vigenciadesde &gt;= '2026-11-01' AND vigenciadesde &lt;= '2026-11-30'</code>. ¿Cuántas filas devuelve?</>}
            opciones={[
                { texto: '17, las mismas: el filtro dice lo mismo con otras palabras', correcta: false },
                { texto: '16: se pierde la fila que empezó el 31 de octubre', correcta: true, justificacion: 'Esa fila tiene vigenciadesde = 2026-10-31, fuera del nuevo filtro, aunque estuvo vigente del 1 al 3 de noviembre. Lo comprobamos contra la API: 16 filas.' },
                { texto: '30, una por cada día de noviembre', correcta: false },
                { texto: 'Un error 400, porque AND no se puede usar dos veces', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 3. Métodos y códigos */

const ProtocoloSection = () => (
    <div className="prose-lp">
        <h3>Métodos: lo que le pides al servidor</h3>
        <p>El método dice qué quieres hacer con el recurso. Dos propiedades importan más que los nombres. Un método es <strong>seguro</strong> si su semántica es de solo lectura: no pides ningún cambio en el servidor. GET, HEAD, OPTIONS y TRACE son seguros <Cita k='fielding2022semantics' loc='§9.2.1' />. Un método es <strong>idempotente</strong> si repetir la misma petición tiene el mismo efecto que hacerla una vez; lo son PUT, DELETE y los métodos seguros <Cita k='fielding2022semantics' loc='§9.2.2' />.</p>
        <table>
            <thead><tr><th>Método</th><th>Para qué</th><th>¿Seguro?</th><th>¿Idempotente?</th></tr></thead>
            <tbody>
                <tr><td><code>GET</code></td><td>Pedir una representación del recurso</td><td>Sí</td><td>Sí</td></tr>
                <tr><td><code>HEAD</code></td><td>Como GET, pero solo los encabezados</td><td>Sí</td><td>Sí</td></tr>
                <tr><td><code>POST</code></td><td>Enviar datos para que el recurso los procese</td><td>No</td><td>No</td></tr>
                <tr><td><code>PUT</code></td><td>Crear o reemplazar el recurso con lo que envías</td><td>No</td><td>Sí</td></tr>
                <tr><td><code>DELETE</code></td><td>Eliminar el recurso</td><td>No</td><td>Sí</td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en <Cita k='fielding2022semantics' loc='§9.2 y §9.3' narrativa /></Fuente>
        <p>«Seguro» aquí no quiere decir <em>confidencial</em>. Que GET sea seguro no protege tus datos; lo que los protege en el camino es HTTPS. Lo que sí es cierto es que una URL se comparte, se guarda en marcadores y queda en los registros de los servidores, así que no conviene meter en ella nada sensible <Cita k='fielding2022semantics' loc='§17.9' />. Y un GET no debería llevar contenido: si se lo pones, no tiene semántica definida y algunos servidores rechazan la petición <Cita k='fielding2022semantics' loc='§9.3.1' />.</p>

        <h3>Códigos de estado: lo que te responde</h3>
        <p>Son tres cifras, y la primera dice la clase de respuesta <Cita k='fielding2022semantics' loc='§15' />:</p>
        <table>
            <thead><tr><th>Clase</th><th>Significado</th><th>En este curso</th></tr></thead>
            <tbody>
                <tr><td>1xx</td><td>Informativa: se recibió y sigue el proceso</td><td>No los vas a ver</td></tr>
                <tr><td>2xx</td><td>Éxito: se recibió, se entendió y se aceptó</td><td><code>200</code> de la primera petición</td></tr>
                <tr><td>3xx</td><td>Redirección: falta otra acción</td><td>requests las sigue por ti</td></tr>
                <tr><td>4xx</td><td>Error del cliente: la petición está mal o no se puede atender</td><td><code>400</code>, <code>403</code>, <code>404</code>, <code>422</code> (semana 6), <code>429</code></td></tr>
                <tr><td>5xx</td><td>Error del servidor: falló con una petición en apariencia válida</td><td>No dependen de ti; reintentar más tarde</td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en <Cita k='fielding2022semantics' loc='§15' narrativa /></Fuente>

        <p>Los errores no se estudian en abstracto: se provocan. Estas cuatro peticiones están mal a propósito:</p>
        <CodeBlock title="errores.py" lang="python" code={CODIGO_ERRORES} />
        <Accordion items={[{ titulo: 'Ver salida (ejecutada el 2026-12-03)', contenido: (<CodeBlock lang="text" code={SALIDA_ERRORES} />) }]} />
        <p>El <code>400</code> dice que el servidor percibe un error del cliente, como una sintaxis mal formada <Cita k='fielding2022semantics' loc='§15.5.1' />: aquí, una columna que no existe o un <code>$limit</code> que no es número. El <code>404</code>, que no encontró el recurso <Cita k='fielding2022semantics' loc='§15.5.5' />. El <code>403</code>, que entendió la petición y se niega a cumplirla <Cita k='fielding2022semantics' loc='§15.5.4' />. El cuerpo de la respuesta dice por qué: <code>"code": "authentication_required"</code>. Para escribir en el conjunto hay que identificarse, y la petición no llevaba credenciales (comprobado el 2026-12-27). Al final de la sección vuelves sobre ese 403.</p>
        <p>Hay otros dos que conviene reconocer. El <code>422 Unprocessable Content</code> significa que el contenido tiene la sintaxis correcta pero el servidor no puede procesar lo que pide <Cita k='fielding2022semantics' loc='§15.5.21' />; es el que devuelve FastAPI cuando un dato no pasa la validación, y lo verás en la semana 6. El <code>429 Too Many Requests</code> indica que enviaste demasiadas peticiones en un tiempo dado <Cita k='nottingham2012additional' loc='§4' />. Esta API lo usa cuando limita: sin token de aplicación, las peticiones salen de un cupo compartido por dirección IP <Cita k='socrata-doc-app-tokens' loc='«Throttling limits»' />.</p>
        <p>Tampoco es cierto que POST no tenga límite: un servidor puede rechazar un cuerpo demasiado grande con <code>413 Content Too Large</code> <Cita k='fielding2022semantics' loc='§15.5.14' />.</p>

        <Emparejamiento
            titulo="¿Qué código provoca cada petición?"
            enunciado="Relaciona cada petición con el código que esperarías de esta API."
            lang="text"
            etiquetaIzq="Petición"
            etiquetaDer="Código"
            izquierda={[
                'GET con $where=valor > 3000',
                'GET con $where=precio > 3000',
                'GET a /resource/abcd-1234.json',
                'Mil peticiones seguidas sin token',
            ]}
            derecha={['404', '429', '200', '400']}
            solucion={[2, 3, 0, 1]}
        />

        <Box type="info" label="Credenciales: dónde van y dónde no">
            <p>Esta API no pide credenciales para leer, pero muchas sí. Tres formas que vas a encontrar:</p>
            <ul>
                <li><strong>Basic</strong>: usuario y contraseña en un encabezado. No es un método seguro de autenticación: la contraseña viaja en claro, así que no debe usarse sin HTTPS <Cita k='reschke2015basic' loc='§4' />.</li>
                <li><strong>Una clave en un encabezado que define cada API</strong>, como el <code>X-App-Token</code> de esta, que sirve sobre todo para atribuir las peticiones y subir el cupo, no necesariamente para autenticar <Cita k='socrata-doc-app-tokens' loc='«Throttling limits» y «Using your Application Token»' />. El prefijo <code>X-</code> es una costumbre vieja que la recomendación actual pide no usar en parámetros nuevos <Cita k='saintandre2012deprecating' loc='§3' />.</li>
                <li><strong>Bearer token</strong>, el de OAuth 2.0: va en un encabezado (o en el cuerpo del mensaje), no en la URL, porque los navegadores y los servidores pueden no proteger bien las URL en historiales y registros <Cita k='jones2012bearer' loc='§5.3' />.</li>
            </ul>
            <p className="mb-0">Las claves de verdad llegan en la semana 8, con <code>.env</code> y la configuración. La versión más nueva de esta API ya exige un token de aplicación o un usuario en cada consulta <Cita k='socrata-doc-endpoints' loc='«Version 3.0 (Latest)»' />; el curso usa el punto de acceso <code>/resource/</code>, que hoy responde sin él.</p>
        </Box>

        <Ejercicio tipo="E8"><MCQ
            /* fuente-ok: la pregunta remite a RFC 9110 §15.5.2 y §15.5.4; el 403 y el 401 están citados en esta sección */
            pregunta="Tu POST recibió un 403 con el mensaje «authentication_required». Según RFC 9110, ¿qué código describe mejor una petición a la que le faltan credenciales?"
            opciones={[
                { texto: '403: el servidor entendió la petición y se niega a cumplirla', correcta: false },
                { texto: '404: el recurso no existe para ti', correcta: false },
                { texto: '401, con un encabezado WWW-Authenticate', correcta: true, justificacion: 'El 401 indica que faltan credenciales válidas, y quien lo envía debe incluir WWW-Authenticate con el desafío (§15.5.2). El 403 dice que el servidor entendió y se niega (§15.5.4), lo que también puede pasar por razones ajenas a las credenciales. Leer bien un código es leer qué te pide hacer a continuación.' },
                { texto: '400: la petición está mal formada', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 4. Validar a mano */

const ValidacionSection = () => (
    <div className="prose-lp">
        <h3>La fuente, en funciones</h3>
        <p>Este es el archivo <code>src/fuente.py</code> de <code>trm-api</code> en la etiqueta <code>cap-02</code>. Dos funciones hacen el trabajo: <code>pedir_trm</code> habla con la API y <code>a_registro</code> convierte cada fila de texto en un registro con tipos de Python.</p>
        <CodeBlock title="src/fuente.py (primera parte)" lang="python" code={CODIGO_FUENTE} />
        <p>Mira lo que <code>pedir_trm</code> <em>no</em> hace: no atrapa el error para devolver una lista vacía. <code>raise_for_status()</code> lanza una excepción si el código es de error <Cita k='requests-doc-quickstart' loc='«Errors and Exceptions»' />, y esa excepción sube hasta quien llamó. Una lista vacía diría «no hubo TRM en noviembre», que es falso; un error dice «no pude preguntar», que es verdad.</p>
        <CodeBlock title="usar_fuente.py" lang="python" code={CODIGO_USAR_FUENTE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_USAR_FUENTE} />) }]} />
        <p>Cada rechazo dice qué está mal. El segundo es el que más vas a ver con datos colombianos: <code>"3.235,59"</code> usa coma decimal y punto de miles, y <code>float()</code> no lo entiende.</p>

        <DetectaError
            titulo="Diagnostica el cliente"
            enunciado={<>Esta función debía dar la TRM de un día. Un martes la API respondió <code>503</code>, y el informe del mes mostró una caída de la TRM a cero. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                'def trm_del_dia(dia: date) -> float:',
                '    try:',
                '        filas = pedir_trm(dia, dia)',
                '        return float(filas[0]["valor"])',
                '    except Exception:',
                '        return 0.0',
            ]}
            lineaCorrecta={6}
            tipos={[
                'Error de sintaxis: falta un except con nombre.',
                'Error de lógica: un fallo se disfraza de dato.',
                'Error de tipo: float no acepta texto.',
                'Error de red: falta el timeout.',
            ]}
            tipoCorrecto={1}
            consecuencias={[
                'El programa se detiene y el informe no se genera.',
                'La API bloquea las peticiones siguientes.',
                'Un 0 entra en los datos como si fuera una TRM.',
                'El informe sale vacío y con un aviso.',
            ]}
            consecuenciaCorrecta={2}
            explicacion={<>El <code>except Exception</code> atrapa el <code>HTTPError</code> del 503 y la función devuelve <code>0.0</code>, un número que parece un dato. Lo correcto es dejar que la excepción suba, o devolver <code>None</code> y obligar a quien llama a decidir qué hacer con el hueco.</>}
            impacto={<>Un 0 no es un dato faltante, es un dato falso. Mira en el bloque siguiente lo que le hace a una media.</>}
        />

        <h3>Un hueco no es un cero</h3>
        <p>La misma trampa aparece sin errores de red. La TRM de un sábado rige hasta el lunes o el martes, así que esos días no tienen fila propia. Si cuentas solo las fechas de inicio y rellenas los demás días con 0, esto es lo que pasa:</p>
        <CodeBlock title="huecos.py" lang="python" code={CODIGO_CEROS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CEROS} />) }]} />
        <p>Catorce ceros bajan la media casi a la mitad. Cuando falta un dato, la marca honesta es <code>None</code> y una decisión explícita sobre qué hacer con él; aquí la decisión correcta ni siquiera es imputar, sino leer bien el intervalo de vigencia. Qué es una observación cuando la serie no es diaria es la pregunta del capítulo 7.</p>

        <Box type="tip" label="Lo que viene en la semana 4">
            <p className="mb-0">Todo lo que hace <code>a_registro</code> —convertir texto a número, leer fechas, rechazar con un mensaje claro— lo hace Pydantic a partir de unas anotaciones de tipo. Escribirlo a mano una vez es la mejor manera de entender qué te ahorra.</p>
        </Box>

        <h3>¿Cuántos datos hay?</h3>
        <p>Antes de analizar una serie conviene preguntarle a la fuente cuántas filas tiene y desde cuándo. La API agrega por ti:</p>
        <CodeBlock lang="python" code={`params = {
    "$select": "count(*) AS filas, min(vigenciadesde) AS desde, max(vigenciadesde) AS hasta",
    "$where": "vigenciadesde < '2026-12-01'",
}
print(requests.get(URL, params=params, timeout=10).json())`} />
        <Accordion items={[{ titulo: 'Ver salida (ejecutada el 2026-12-03)', contenido: (<CodeBlock lang="text" code={`[{'filas': '8395', 'desde': '1991-12-02T00:00:00.000', 'hasta': '2026-11-28T00:00:00.000'}]`} />) }]} />

        <Ejercicio tipo="E7"><MCQ
            pregunta="De diciembre de 1991 a noviembre de 2026 hay unos 12 780 días, y la API devuelve 8395 filas. ¿Qué dice esa diferencia?"
            opciones={[
                { texto: 'Que faltan datos de unos 4400 días', correcta: false },
                { texto: 'Que la API corta la respuesta en 1000 filas', correcta: false },
                { texto: 'Que una fila cubre a veces varios días', correcta: true, justificacion: 'Las filas son intervalos de vigencia: fines de semana y festivos quedan dentro de la fila anterior. Contar filas no es contar días, y por eso un rendimiento «diario» exige decidir sobre qué paso de tiempo se mide (capítulo 7). Fíjate además en que el conteo también llegó como texto.' },
                { texto: 'Que hay días con dos TRM distintas', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 5. JSON frente a pickle */

const SerializacionSection = () => (
    <div className="prose-lp">
        <h3>Serializar: convertir un objeto en algo que viaja</h3>
        <p>Tu registro tiene un <code>float</code> y dos <code>date</code>. Para guardarlo en un archivo o enviarlo por la red hay que convertirlo en bytes o en texto: eso es serializar. Las dos opciones de la biblioteca estándar son JSON y pickle, y no son intercambiables.</p>

        <h3>JSON: texto que cualquiera lee</h3>
        <p>Un valor JSON es un objeto, un arreglo, un número, una cadena o uno de <code>true</code>, <code>false</code> y <code>null</code>; no hay más <Cita k='bray2017json' loc='§3' />. Python convierte un <code>dict</code> en objeto, una lista <em>o una tupla</em> en arreglo y <code>None</code> en <code>null</code> <Cita k='python-doc-json' loc='tabla de conversión de JSONEncoder' />. Lo que no está en la lista, como una fecha, no se puede escribir sin decidir antes cómo:</p>
        <CodeBlock title="json_ida_y_vuelta.py" lang="python" code={CODIGO_JSON} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_JSON} />) }]} />
        <p>Tres pérdidas en tres líneas: la fecha no se pudo escribir, la tupla volvió como lista y la clave <code>7</code> volvió como <code>"7"</code>, porque las claves de un objeto JSON siempre son cadenas <Cita k='python-doc-json' loc='nota sobre las claves' />. Por eso <code>trm-api</code> serializa con dos funciones explícitas, que escriben la fecha en ISO 8601 y la reconstruyen al leer:</p>
        <CodeBlock title="src/fuente.py (segunda parte)" lang="python" code={CODIGO_SERIALIZAR} />
        <FiguraViaje />

        <h3>pickle: rápido, de Python a Python, y peligroso</h3>
        <CodeBlock title="pickle_prueba.py" lang="python" code={CODIGO_PICKLE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_PICKLE} />) }]} />
        <p>pickle guarda la fecha sin pedir nada, porque escribe objetos de Python, no texto estándar. Desde Python 3.14 usa por defecto el protocolo 5 <Cita k='python-doc-pickle' loc='«Data stream format»' />; por eso los bytes empiezan con <code>\x80\x05</code>. Pero no guarda todo: las funciones se guardan por su nombre completo, no por su código, así que quien las lea tiene que poder importar el mismo módulo <Cita k='python-doc-pickle' loc='«What can be pickled and unpickled?»' />, y una <code>lambda</code> no tiene nombre que guardar.</p>
        <Box type="warn" label="Nunca abras un pickle que no sea tuyo">
            <p className="mb-0">Es posible construir datos de pickle que ejecuten código arbitrario al leerlos; la documentación pide no abrir nunca uno que pueda venir de una fuente no confiable <Cita k='python-doc-pickle' loc='aviso inicial' />. Y aun siendo tuyo, scikit-learn no ofrece ninguna manera soportada de cargar un modelo entrenado con otra versión de la librería <Cita k='sklearn-doc-persistence' loc='§11.5' />. Lo vas a usar en la semana 13, con esas dos precauciones.</p>
        </Box>
        <table>
            <thead><tr><th></th><th>JSON</th><th>pickle</th></tr></thead>
            <tbody>
                <tr><td>Formato</td><td>Texto</td><td>Bytes propios de Python</td></tr>
                <tr><td>Quién lo lee</td><td>Cualquier lenguaje</td><td>Solo Python, con los mismos módulos</td></tr>
                <tr><td>Tipos</td><td>Solo los de JSON; lo demás se convierte a mano</td><td>Casi cualquier objeto de Python</td></tr>
                <tr><td>Abrir uno ajeno</td><td>Sin riesgo de ejecutar código</td><td>Puede ejecutar código arbitrario</td></tr>
                <tr><td>En este curso</td><td>Toda comunicación entre servicios</td><td>Guardar un modelo propio (semana 13)</td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en <Cita k='python-doc-pickle' loc='«Comparison with json»' narrativa /> y <Cita k='python-doc-pickle' loc='«What can be pickled and unpickled?»' narrativa />; la última fila es criterio del curso</Fuente>

        <TablaTraza
            titulo="Traza: un diccionario de ida y vuelta"
            enunciado={<>Completa la columna <strong>Resultado</strong> para <code>d = {'{'}"t": (1, 2), 3: None{'}'}</code>.</>}
            codigo={`import json
d = {"t": (1, 2), 3: None}
texto = json.dumps(d)
otra = json.loads(texto)
print(otra == d)`}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'instruccion', titulo: 'Qué se ejecuta' },
                { clave: 'resultado', titulo: 'Resultado' },
            ]}
            ocultas={['resultado']}
            filas={[
                { paso: 1, instruccion: 'json.dumps(d)', resultado: '\'{"t": [1, 2], "3": null}\'' },
                { paso: 2, instruccion: 'json.loads(texto)', resultado: "{'t': [1, 2], '3': None}" },
                { paso: 3, instruccion: 'otra == d', resultado: 'False' },
            ]}
            pista="Fíjate en la tupla y en la clave numérica."
        />

        <Ejercicio tipo="E8"><MCQ
            pregunta="Otro equipo, que trabaja en R, necesita la serie limpia de la TRM que calculaste. ¿Cómo se la entregas?"
            opciones={[
                /* fuente-ok: ISO 8601 es el nombre del formato de fecha que produce date.isoformat(), ejecutado en esta sección */
                { texto: 'En JSON, con las fechas en ISO 8601', correcta: true, justificacion: 'JSON lo lee cualquier lenguaje y abrirlo no ejecuta código. El costo es decidir cómo viajan las fechas (texto ISO 8601) y documentarlo. Un pickle solo lo lee Python, y abrir uno ajeno es un riesgo.' },
                { texto: 'En un pickle: guarda las fechas sin trabajo extra', correcta: false },
                { texto: 'En un pickle con protocolo 5', correcta: false },
                { texto: 'Da igual: los dos guardan lo mismo', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 6. Dependencias */

const DependenciasSection = () => (
    <div className="prose-lp">
        <h3>Una dependencia nueva, en el requirements.txt de siempre</h3>
        <p>No empiezas de cero: el repositorio de la semana 1 ya tiene su entorno y su <code>requirements.txt</code>. Esta semana solo añades <code>requests</code>, con su versión exacta, y las anotaciones de tipo que usa mypy para revisarlo:</p>
        <CodeBlock title="requirements.txt (trm-api, cap-02)" lang="text" code={`requests==2.34.2
pytest==9.2.0
mypy==2.4.1
types-requests==2.33.0.20261030`} />
        <p>Lo que dijimos en la semana 1 sigue valiendo: fijar versiones supone que nadie cambia un paquete sin subir su número <Cita k='pip-doc-repeatable' loc='«Pinning the package versions»' />. Fijas versiones; no fijas la máquina.</p>
        <Box type="info" label="Si pip se niega a instalar">
            <p className="mb-0">En muchos sistemas, <code>pip install</code> fuera de un entorno virtual termina con un error de «externally-managed-environment». No es una falla: es la PEP 668, que permite a una instalación de Python avisar que sus paquetes globales los administra el sistema operativo, y recomienda usar pip dentro de un entorno virtual <Cita k='pep0668' loc='«Abstract»' />. Activa tu <code>.venv</code> y vuelve a intentarlo.</p>
        </Box>
        <OrdenaPasos
            titulo="Ordena el camino de un dato"
            enunciado="De la API al texto que vas a guardar: ordena lo que hace tu programa."
            lang="python"
            pasos={[
                'respuesta = requests.get(URL, params=params, timeout=10)',
                'respuesta.raise_for_status()',
                'filas = respuesta.json()',
                'registros = [a_registro(f) for f in filas]',
                'texto = serializar(registros)',
            ]}
            pista="No conviertas a JSON una respuesta que puede ser un error, y no valides lo que todavía es texto sin leer."
        />
    </div>
);

/* ------------------------------------------------------------ 7. Práctica guiada */

const PracticaSection = () => (
    <div className="prose-lp">
        <p>Esta es la práctica de la sesión (180 min). Al terminar, tu proyecto tiene su primera fuente de datos real, validada y probada sin depender de la red.</p>
        <h3>Probar sin red</h3>
        <p>Una prueba que llama a la API real falla cuando la API cae, tarda o cambia sus datos, y entonces no sabes si el error es tuyo. Por eso las pruebas de <code>trm-api</code> sustituyen <code>requests.get</code> por una respuesta falsa (con <code>monkeypatch</code>, de pytest) y leen una muestra congelada: la respuesta real de noviembre de 2026, guardada sin cambios.</p>
        <CodeBlock title="tests/test_fuente.py (extracto)" lang="python" code={CODIGO_PRUEBA} />
        <p>La muestra es un extracto de un conjunto con licencia CC BY-SA 4.0: si la compartes, conservas la identificación del creador y el aviso de la licencia <Cita k='cc-by-sa-40' loc='§3(a)' />. Por eso <code>trm-api</code> la acompaña de un archivo con la atribución.</p>
        <Ejercicio tipo="E8"><Reto
            titulo="La fuente de la TRM en tu proyecto"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero.</li>
                    <li>Una fila con <code>"valor": "3.235,59"</code> o sin <code>valor</code> produce un <code>ValueError</code> con un mensaje que dice qué está mal.</li>
                    <li>Si la API responde 404 o 503, tu función lanza un error; no devuelve una lista vacía ni un 0.</li>
                    <li><code>mypy src</code> no encuentra errores y <code>requests</code> está fijado en <code>requirements.txt</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En el repositorio de tu proyecto, crea <code>src/fuente_trm.py</code> con una función que pida la TRM de un rango de fechas (con <code>timeout</code> y <code>raise_for_status</code>) y otra que convierta cada fila en un registro con un <code>float</code> y dos <code>date</code>, o lance <code>ValueError</code>. Tu proyecto la necesita: su capa macroeconómica usa el dólar.</li>
                <li>Guarda la respuesta de un mes que ya terminó en <code>tests/datos/</code>, sin cambios, con un archivo que diga de dónde salió y bajo qué licencia.</li>
                <li>En <code>tests/test_fuente_trm.py</code>, tres pruebas sin red: la consulta que se arma, el error que no se esconde y la conversión de la muestra.</li>
                <li>Añade <code>requests</code> con su versión exacta a <code>requirements.txt</code>.</li>
                <li>Haz commits con sentido y súbelos.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace al repositorio. Si te atascas, compara con la etiqueta <code>cap-02</code> de <code>trm-api</code>, pero escribe tu versión.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 8. Repaso: funciones */

const FuncionesSection = () => (
    <div className="prose-lp">
        <p>Material de consulta, por debajo del nivel de la semana: está aquí para quien llegue con poca práctica escribiendo funciones. Si ya las escribes con soltura, sáltalo.</p>
        <h3>Lo mínimo que usa este capítulo</h3>
        <CodeBlock title="funciones.py" lang="python" code={CODIGO_FUNCIONES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_FUNCIONES} />) }]} />
        <ul>
            <li><code>def</code>, el nombre, los parámetros con su anotación de tipo y, después de la flecha, el tipo que devuelve.</li>
            <li>La cadena entre comillas triples es la documentación: dice qué hace la función, no cómo.</li>
            <li><code>minimo</code> y <code>maximo</code> tienen <strong>valor por defecto</strong>: si no los pasas, se usan esos. Puedes pasarlos por nombre (<code>maximo=4000.0</code>).</li>
            <li><code>return</code> devuelve el resultado; una función que solo imprime no le sirve a otra función.</li>
        </ul>
    </div>
);

/* ------------------------------------------------------------ 9. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Pedir', desc: 'GET con params y timeout' },
            { num: 2, title: 'Comprobar', desc: 'El código de estado, sin esconder errores' },
            { num: 3, title: 'Convertir', desc: 'De texto a float y date, a mano' },
            /* fuente-ok: ISO 8601, el formato de date.isoformat() de la sección 5 */
            { num: 4, title: 'Guardar', desc: 'JSON con fechas ISO 8601' },
        ]} />

        <h3>Puente al capítulo 3</h3>
        <p>Tus registros son diccionarios sueltos, y cada función que los usa tiene que saber qué claves traen. En la semana 3 los vas a reunir en una estructura que guarda la serie entera y sabe calcular sus propios rendimientos: <code>SerieTRM</code>, tu primera clase.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: '¿Qué quiere decir que GET sea un método «seguro»?',
                opciones: [
                    { texto: 'Que cifra los datos que envía al servidor.', correcta: false },
                    { texto: 'Que no pide ningún cambio en el servidor.', correcta: true },
                    { texto: 'Que nunca devuelve un código de error.', correcta: false },
                    { texto: 'Que solo lo pueden usar clientes con credenciales.', correcta: false },
                ],
                /* fuente-ok: RFC 9110 §9.2.1 está citado en la sección 3 */
                justificacion: 'Seguro es una propiedad de la semántica: solo lectura (RFC 9110, §9.2.1). La confidencialidad la da HTTPS, no el método.',
            },
            {
                pregunta: 'La API devolvió 503. ¿Qué debe hacer tu función pedir_trm?',
                opciones: [
                    { texto: 'Devolver una lista vacía para que el programa siga.', correcta: false },
                    { texto: 'Devolver 0.0 como valor de la TRM de ese día.', correcta: false },
                    { texto: 'Lanzar una excepción que suba hasta quien llamó.', correcta: true },
                    { texto: 'Reintentar en un ciclo sin límite hasta que responda.', correcta: false },
                ],
                justificacion: 'Un fallo disfrazado de dato (lista vacía, 0.0) contamina el análisis sin avisar. raise_for_status lanza la excepción; quien llama decide qué hacer.',
            },
            {
                pregunta: 'Escribes {"rango": (1, 2)} con json.dumps y lo lees con json.loads. ¿Qué recuperas?',
                opciones: [
                    { texto: "{'rango': [1, 2]}", correcta: true },
                    { texto: "{'rango': (1, 2)}, igual que el original", correcta: false },
                    { texto: "{'rango': '(1, 2)'}, la tupla como texto", correcta: false },
                    { texto: 'Un TypeError: JSON no acepta tuplas', correcta: false },
                ],
                justificacion: 'JSON solo tiene arreglos; la tupla sale como arreglo y vuelve como lista. La ida y vuelta no siempre devuelve el mismo tipo.',
            },
            {
                pregunta: '¿Por qué valor llega como "3182.99" y no como 3182.99?',
                opciones: [
                    { texto: 'Por un error de la API que se corregirá pronto.', correcta: false },
                    { texto: 'Porque requests convierte todo el contenido a texto.', correcta: false },
                    { texto: 'Porque JSON no tiene un tipo para números con decimales.', correcta: false },
                    { texto: 'Para no perder precisión al leerlo como JSON.', correcta: true },
                ],
                justificacion: 'La documentación de la API lo explica: sus números pueden ser más grandes o más precisos de lo que admite un lector de JSON, así que se envían como cadenas. Convertirlos es trabajo de quien los recibe.',
            },
            {
                pregunta: 'Un compañero te pasa un archivo modelo.pkl por correo. ¿Qué haces?',
                opciones: [
                    { texto: 'Lo cargas con pickle.load; es solo un modelo.', correcta: false },
                    { texto: 'No lo abres si no confías en su origen.', correcta: true },
                    { texto: 'Lo conviertes antes a JSON y luego lo abres.', correcta: false },
                    { texto: 'Lo abres con el protocolo 5, que es seguro.', correcta: false },
                ],
                justificacion: 'Leer un pickle puede ejecutar código arbitrario. Ningún protocolo lo evita; la única defensa es no abrir pickles de origen no confiable.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://developer.mozilla.org/es/docs/Web/HTTP/Overview" target="_blank" rel="noopener">MDN: generalidades del protocolo HTTP</a>.</li>
            <li><a href="https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3" target="_blank" rel="noopener">La TRM en datos.gov.co</a>: su documentación de API y sus columnas.</li>
        </ul>

        <Referencias />
    </div>
);
