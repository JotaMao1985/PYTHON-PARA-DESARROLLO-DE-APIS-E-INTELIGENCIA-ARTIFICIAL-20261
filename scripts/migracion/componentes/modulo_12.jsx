/* ============================================================
   CAPÍTULO 12 — secciones propias, reescritas a mano (2026-12-16)

   Salen del plan PLAN_TAREA_CAPITULO_12_CONTENIDO.md (C12-A a C12-L, aprobado
   por el docente el 2026-12-16) y de la línea base del vault. Reglas:
    · Todo lo que se muestra se ejecutó el 2026-12-15 o el 2026-12-16: en GitHub
      Actions y en Render (plan gratuito) con el repositorio público trm-api, o
      en local con Docker 29.8.2 en un Mac arm64. Las salidas van congeladas.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/12.yaml.
    · Ni la URL de la base ni un token aparecen en ninguna parte.
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const DATOS = {"ci": {"pruebas": {"cola": 2, "total": 49, "pasos": [["Set up job", 1], ["Initialize containers", 14], ["Run actions/checkout@v7", 1], ["Run actions/setup-python@v7", 2], ["Run pip install -r requirements-dev.txt", 13], ["Tipos", 7], ["La suite, con SQLite", 5], ["Las migraciones, en PostgreSQL", 3], ["Post Run actions/setup-python@v7", 0], ["Post Run actions/checkout@v7", 0], ["Stop containers", 2], ["Complete job", 0]]}, "imagen": {"cola": 1, "total": 35, "pasos": [["Set up job", 1], ["Run actions/checkout@v7", 0], ["La suite, dentro de la imagen", 26], ["La imagen que se entrega, arriba y con salud", 5], ["Post Run actions/checkout@v7", 1], ["Complete job", 0]]}}, "fusion_a_ci": 52, "espera": 7, "despliegue": 146};

const CODIGO_CI = `name: CI
on:
  push:
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  pruebas:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: trm
          POSTGRES_PASSWORD: prueba  # de una base que vive lo que dura el trabajo
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U trm" --health-interval 5s --health-timeout 5s --health-retries 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version-file: .python-version
          cache: pip
          cache-dependency-path: requirements*.txt
      - run: pip install -r requirements-dev.txt
      - name: Tipos
        run: python -m mypy src
      - name: La suite, con SQLite
        run: python -m pytest --cov=src --cov-branch
      - name: Las migraciones, en PostgreSQL
        env:
          URL_PRUEBAS: postgresql://trm:prueba@localhost:5432/trm
        run: python -m pytest -m migraciones --cov=src --cov-branch --cov-append --cov-fail-under=95
  imagen:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - name: La suite, dentro de la imagen
        run: |
          docker build --target pruebas -t trm-api:pruebas .
          docker run --rm trm-api:pruebas
      - name: La imagen que se entrega, arriba y con salud
        run: |
          docker build -t trm-api:ci .
          docker run -d --name trm -e PORT=10000 -p 10000:10000 trm-api:ci
          curl --silent --show-error --fail --retry 15 --retry-delay 1 --retry-all-errors http://127.0.0.1:10000/health
      - name: El registro, si algo falló
        if: failure()
        run: docker logs trm`;

const CODIGO_RENDER = `# Lo que Render crea y cómo lo configura (capítulo 12). Sin secretos: este archivo se sube a git.
services:
  - type: web
    name: trm-api
    runtime: docker
    plan: free
    region: virginia
    branch: main
    healthCheckPath: /health
    autoDeployTrigger: checksPass  # espera a que la CI termine bien
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: trm-db
          property: connectionString
      - key: WEB_CONCURRENCY  # uvicorn la lee: cuántos procesos atienden
        value: "1"
databases:
  - name: trm-db
    plan: free  # vence a los 30 días de creada
    region: virginia  # la misma del servicio: así se hablan por la red interna
    postgresMajorVersion: "16"
    ipAllowList: []  # nadie entra desde fuera de Render`;

const CODIGO_REGISTROS = `"""Lo que el servicio escribe mientras corre (capítulo 12): una línea por evento, a la salida estándar y en UTC.

La plataforma guarda lo que sale por ahí. El servicio no sabe de archivos ni de rotación.
"""
import logging
import logging.config
import time


class SinSondeos(logging.Filter):
    """La plataforma pide /health cada pocos segundos: un 200 ahí no es noticia. Uno que falla sí se escribe."""

    def filter(self, record: logging.LogRecord) -> bool:
        a = record.args  # uvicorn.access: cliente, método, ruta, versión de HTTP y código
        return not (isinstance(a, tuple) and len(a) == 5 and a[2] == "/health" and a[4] == 200)


class EnUTC(logging.Formatter):
    converter = staticmethod(time.gmtime)


def configurar(nivel: str) -> None:
    """Un solo formato para la app y para uvicorn. La llama el lifespan con Settings.nivel_log."""
    logging.config.dictConfig({
        "version": 1,
        "disable_existing_loggers": False,
        "filters": {"sondeos": {"()": SinSondeos}},
        "formatters": {"linea": {
            "()": EnUTC,
            "format": "%(asctime)s %(levelname)-7s %(name)s | %(message)s",
            "datefmt": "%Y-%m-%dT%H:%M:%SZ",
        }},
        "handlers": {"salida": {"class": "logging.StreamHandler", "stream": "ext://sys.stdout", "formatter": "linea"}},
        "root": {"level": nivel, "handlers": ["salida"]},
        "loggers": {
            # uvicorn trae sus propios manejadores: se quitan para que sus líneas suban a la raíz y salgan iguales
            "uvicorn": {"handlers": [], "propagate": True},
            "uvicorn.access": {"handlers": [], "propagate": True, "filters": ["sondeos"]},
            "alembic": {"level": "WARNING"},  # el lifespan pregunta por la revisión: que no lo anuncie cada vez
        },
    })`;

const CODIGO_PR_ROJO = `--- a/src/serie.py
+++ b/src/serie.py
@@ -74,4 +74,4 @@ class SerieTRM:
         r = self.rendimientos(logaritmicos=True)
         if not 2 <= ventana <= len(r):
             raise ValueError(f"la ventana debe estar entre 2 y {len(r)}; llegó {ventana}")
-        return [statistics.stdev(r[i - ventana:i]) for i in range(ventana, len(r) + 1)]
+        return [statistics.pstdev(r[i - ventana:i]) for i in range(ventana, len(r) + 1)]`;

const CODIGO_SESION = `@lru_cache
def motor_para(url: str) -> Engine:
    """El motor de la URL, creado la primera vez que se pide y reusado después: guarda el pool de conexiones."""
    # pool_pre_ping (capítulo 12): una base aparte puede cortar una conexión guardada; se comprueba antes de usarla
    return crear_motor(url, pool_pre_ping=True)`;

const SALIDA_PR_ROJO = `E       assert [0.010000333353334771] == [0.0141426070...047 ± 1.4e-08]
E         At index 0 diff: 0.010000333353334771 != 0.014142607056538047 ± 1.4e-08
…
FAILED tests/test_serie.py::test_la_volatilidad_es_la_desviacion_muestral …
================== 1 failed, 153 passed, 19 warnings in 2.32s ==================`;

const SALIDA_PUSH = `$ git push origin main
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: Review all repository rules at https://github.com/JotaMao1985/trm-api/rules?ref=refs%2Fheads%2Fmain
remote:
remote: - Changes must be made through a pull request.
remote:
remote: - 2 of 2 required status checks are expected.
remote:
To https://github.com/JotaMao1985/trm-api.git
 ! [remote rejected] HEAD -> main (push declined due to repository rule violations)`;

const SALIDA_COMPARAR = `$ python scripts/comparar.py http://127.0.0.1:8000 https://trm-api-dt0x.onrender.com
igual    200 200 GET /health
igual    201 201 POST /exposiciones
igual    409 409 POST /exposiciones
igual    200 200 GET /exposiciones/1/var?desde=2026-01-05&hasta=2026-11-27
igual    422 422 GET /exposiciones/1/var?desde=2026-11-03&hasta=2026-11-27
igual    200 200 GET /trm/rendimientos?desde=2026-11-03&hasta=2026-11-27
igual    422 422 GET /trm?desde=2026-11-07&hasta=2026-11-03
igual    404 404 GET /exposiciones/99
igual    200 200 GET /trm/ultima
0 distintas de 9`;

const SALIDA_DATOS = `# 1. DATABASE_URL de la imagen: SQLite, en el disco del contenedor
POST:  {"nombre":"café","monto_usd":50000.0,"id":1}
antes: [{"nombre":"café","monto_usd":50000.0,"id":1}]
contenedor nuevo: []

# 2. DATABASE_URL=postgresql://…, un servidor aparte
POST:  {"nombre":"café","monto_usd":50000.0,"id":1}
antes: [{"nombre":"café","monto_usd":50000.0,"id":1}]
contenedor nuevo: [{"nombre":"café","monto_usd":50000.0,"id":1}]`;

const SALIDA_DOS_MIGRACIONES = `intento 1:  contenedor a, se apagó, código 1;  contenedor b, sigue en marcha
intento 2:  contenedor a, se apagó, código 1;  contenedor b, sigue en marcha
intento 3:  contenedor a, se apagó, código 1;  contenedor b, sigue en marcha
intento 4:  contenedor a, sigue en marcha;  contenedor b, se apagó, código 1
intento 5:  contenedor a, sigue en marcha;  contenedor b, se apagó, código 1

# el error, el mismo las cinco veces
psycopg.errors.UniqueViolation: duplicate key value violates unique constraint "pg_type_typname_nsp_index"`;

const SALIDA_BASE_CAIDA = `GET /health 200
Internal Server Error 500
vuelve la base: [{"nombre":"café","monto_usd":50000.0,"id":1}]`;

const SALIDA_BASE_REGISTRO = `2026-12-16T15:53:43Z INFO    uvicorn.access | 192.168.117.1:56314 - "GET /exposiciones HTTP/1.1" 200
2026-12-16T15:53:43Z INFO    uvicorn.access | 192.168.117.1:56334 - "GET /exposiciones HTTP/1.1" 500
2026-12-16T15:53:43Z ERROR   uvicorn.error | Exception in ASGI application
Traceback (most recent call last):
… (205 líneas de traza)
sqlalchemy.exc.OperationalError: (psycopg.OperationalError) failed to resolve host 'trm-pg': [Errno -2] Name or service not known
(Background on this error at: https://sqlalche.me/e/21/e3q8)
2026-12-16T15:53:43Z INFO    uvicorn.access | 192.168.117.1:56350 - "GET /exposiciones HTTP/1.1" 200`;

const SALIDA_REGISTRO = `INFO:     Started server process [1]
INFO:     Waiting for application startup.
2026-12-16T14:15:30Z INFO    uvicorn.error | Application startup complete.
2026-12-16T14:15:30Z INFO    uvicorn.error | Uvicorn running on http://0.0.0.0:10000 (Press CTRL+C to quit)
2026-12-16T14:15:31Z INFO    uvicorn.access | 192.168.215.1:35670 - "GET / HTTP/1.1" 200
2026-12-16T14:15:31Z INFO    uvicorn.access | 192.168.215.1:35676 - "GET /exposiciones/99 HTTP/1.1" 404
2026-12-16T14:15:31Z WARNING trm_api.rechazos | GET /trm: 1 rechazo(s) ['value_error']
2026-12-16T14:15:31Z INFO    uvicorn.access | 192.168.215.1:35680 - "GET /trm?desde=2026-11-07&hasta=2026-11-03 HTTP/1.1" 422`;

const SALIDA_NIVEL_LOCAL = `$ docker run --rm -e TRM_NIVEL_LOG=VERBOSE trm-api:cap-12
Traceback (most recent call last):
…
pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
nivel_log
  Input should be 'DEBUG', 'INFO', 'WARNING' or 'ERROR' [type=literal_error, input_value='VERBOSE', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/literal_error
$ echo $?
1`;

const SALIDA_REVISION = `$ docker run --rm -e DATABASE_URL=… trm-api:cap-12      # la base ya está en a1b2c3d4e5f6, una migración posterior
FAILED: Can't locate revision identified by 'a1b2c3d4e5f6'
código de salida: 255`;

const SALIDA_SIN_BASE = `$ docker run --rm -e DATABASE_URL=postgresql://trm:prueba@trm-pg:5432/trm trm-api:cap-12
    raise last_exc
sqlalchemy.exc.OperationalError: (psycopg.OperationalError) failed to resolve host 'trm-pg': [Errno -2] Name or service not known
(Background on this error at: https://sqlalche.me/e/21/e3q8)
código de salida: 1`;

const SALIDA_SUSPENSION = `inicio 2026-12-16T16:09:33Z
{"nombre":"café","monto_usd":50000.0,"id":1}
200 primera 33.770770s
200 siguiente 0.362440s
200 siguiente 0.288167s
200 siguiente 0.385139s
fin 2026-12-16T16:10:08Z`;

const CODIGO_SIN_RENDER = `docker build -t trm-api:cap-12 .
docker network create red-trm
docker run -d --name trm-pg --network red-trm -e POSTGRES_USER=trm -e POSTGRES_PASSWORD=prueba postgres:16
docker exec trm-pg pg_isready -U trm          # repite hasta que diga «accepting connections»
docker run -d --name trm --network red-trm -p 10000:10000 -e PORT=10000 -e DATABASE_URL=postgresql://trm:prueba@trm-pg:5432/trm trm-api:cap-12
curl http://127.0.0.1:10000/health
docker logs trm
docker rm -f trm trm-pg; docker network rm red-trm      # al terminar`;

/* Lo que mostró el registro del despliegue que falló (Render, 2026-12-16), recortado a lo ancho. */
const REGISTRO_FALLIDO = [
    '10:36   File "…/migraciones/env.py", line 26, in <module>',
    '10:36     config.set_main_option("sqlalchemy.url", …)',
    '10:36   File "…/pydantic_settings/main.py", line 292',
    '10:36     super().__init__(…)',
    '10:36 pydantic_core….ValidationError: 1 validation error',
    '10:36 nivel_log',
    "10:36   Input should be 'DEBUG', … [input_value='VERBOSE']",
    '10:42 ==> Port scan timeout reached, no open ports detected.',
    '10:42 ==> Docs on specifying a port: https://render.com/…',
];

/* Un relevo de instancias en el registro de Render (Restart service, 2026-12-16). */
const REGISTRO_RELEVO = `10:51:09 AM [w2klp] 2026-12-16T15:51:09Z INFO    uvicorn.access | 10.31.124.134:0 - "GET /exposiciones/1 HTTP/1.1" 200
10:51:09 AM [r6dpc] INFO:     Started server process [1]
10:51:09 AM [r6dpc] INFO:     Waiting for application startup.
10:51:10 AM [r6dpc] 2026-12-16T15:51:10Z INFO    uvicorn.error | Application startup complete.
10:51:10 AM [r6dpc] 2026-12-16T15:51:10Z INFO    uvicorn.error | Uvicorn running on http://0.0.0.0:10000 (Press CTRL+C to quit)
10:51:12 AM [r6dpc] 2026-12-16T15:51:12Z INFO    uvicorn.access | 10.27.158.13:0 - "GET /exposiciones/1 HTTP/1.1" 200
10:51:14 AM [w2klp] 2026-12-16T15:51:14Z INFO    uvicorn.error | Shutting down
10:51:14 AM [w2klp] 2026-12-16T15:51:14Z INFO    uvicorn.error | Application shutdown complete.`;

/* ------------------------------------------------------------ Figuras */

/* El recorrido de un commit hasta la URL, y dónde se detiene. */
const RecorridoDelCommit = () => {
    const pasos = [
        { t: 'Tu máquina', l: ['git push', 'a una rama'], falla: ['lo que corres', 'antes de subir'], borde: '#6B7280', fondo: '#F3F4F6' },
        { t: 'CI', l: ['pruebas', 'e imagen'], falla: ['un check rojo', 'en el PR'], borde: '#0F766E', fondo: '#CCFBF1' },
        { t: 'main', l: ['la regla exige', 'los dos checks'], falla: ['GitHub no', 'deja fusionar'], borde: '#0F766E', fondo: '#CCFBF1' },
        { t: 'Construir', l: ['Render arma', 'la imagen'], falla: ['el despliegue', 'falla'], borde: '#3D008D', fondo: '#EDE9FE' },
        { t: 'Arrancar', l: ['configuración,', 'migración, /health'], falla: ['el despliegue', 'falla'], borde: '#3D008D', fondo: '#EDE9FE' },
        { t: 'La URL', l: ['la versión nueva', 'recibe tráfico'], falla: ['el registro, o', 'tus usuarios'], borde: '#BE185D', fondo: '#FCE7F3' },
    ];
    const w = 106, paso = 116;
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 712 214" className="w-full h-auto" style={{ minWidth: 640 }} role="img"
                aria-label={'Seis estaciones entre el commit y la URL, con lo que avisa si algo falla en cada una. ' + pasos.map((p, i) => `${i + 1}. ${p.t}: ${p.l.join(' ')}; avisa: ${p.falla.join(' ')}`).join('. ') + '. Mientras la estación 6 no se alcance, sigue atendiendo la versión anterior.'}>
                <defs><marker id="punta-recorrido" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#6B7280" /></marker></defs>
                {pasos.map((p, i) => {
                    const x = 10 + i * paso;
                    return (
                        <g key={p.t}>
                            <rect x={x} y="14" width={w} height="72" rx="8" fill={p.fondo} stroke={p.borde} strokeWidth="1.5" />
                            <text x={x + w / 2} y="35" fontSize="13" fontWeight="700" textAnchor="middle" fill={p.borde}>{i + 1}. {p.t}</text>
                            {p.l.map((l, k) => <text key={l} x={x + w / 2} y={55 + 15 * k} fontSize="11" textAnchor="middle" fill="#374151">{l}</text>)}
                            {i < pasos.length - 1 && <path d={`M${x + w} 50 L${x + paso - 1} 50`} stroke="#6B7280" strokeWidth="1.5" markerEnd="url(#punta-recorrido)" />}
                            <path d={`M${x + w / 2} 88 L${x + w / 2} 116`} stroke="#B91C1C" strokeWidth="1.5" strokeDasharray="4 3" />
                            {p.falla.map((l, k) => <text key={l + k} x={x + w / 2} y={132 + 15 * k} fontSize="11" textAnchor="middle" fill="#B91C1C">{l}</text>)}
                        </g>
                    );
                })}
                <path d="M10 168 L582 168" stroke="#374151" strokeWidth="1.5" />
                <path d="M10 162 L10 174 M582 162 L582 174" stroke="#374151" strokeWidth="1.5" />
                <text x="296" y="190" fontSize="12" textAnchor="middle" fill="#374151">si se detiene aquí, la versión anterior sigue atendiendo</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. El recorrido de un commit hasta la URL. En rojo, quién avisa cuando algo falla en cada estación.</figcaption>
            <Fuente propia>con la configuración de <code>trm-api</code> en <code>cap-12</code></Fuente>
        </figure>
    );
};

/* De la fusión a la URL: los segundos de la corrida 49830475703 y del despliegue que siguió. */
const DeLaFusionALaUrl = () => {
    const x = (s) => 92 + 2.62 * s;
    const total = DATOS.fusion_a_ci + DATOS.espera + DATOS.despliegue;
    const color = { base: '#9CA3AF', instalar: '#F59E0B', probar: '#0F766E', entregar: '#3D008D' };
    const clase = (n) => (/suite|Tipos|migraciones/.test(n) ? 'probar' : /pip install/.test(n) ? 'instalar' : /entrega/.test(n) ? 'entregar' : 'base');
    const fila = (job, y) => {
        let s = DATOS.ci[job].cola;
        return DATOS.ci[job].pasos.filter(([, d]) => d > 0).map(([n, d]) => {
            const r = <rect key={job + n} x={x(s)} y={y} width={2.62 * d - 0.6} height="24" fill={color[clase(n)]}><title>{`${n}: ${d} s`}</title></rect>;
            s += d;
            return r;
        });
    };
    const ini = DATOS.fusion_a_ci + DATOS.espera;
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 660 206" className="w-full h-auto" style={{ minWidth: 580 }} role="img"
                aria-label={`Línea de tiempo desde la fusión de un PR en main. La CI termina a los ${DATOS.fusion_a_ci} segundos: el trabajo pruebas corre ${DATOS.ci.pruebas.total} segundos y el trabajo imagen, ${DATOS.ci.imagen.total}, en paralelo. Siete segundos después empieza el despliegue en Render, que dura 2 minutos y 26 segundos. En total, 3 minutos y 25 segundos.`}>
                {[0, 30, 60, 90, 120, 150, 180].map((s) => <g key={s}><path d={`M${x(s)} 18 L${x(s)} 136`} stroke="#E5E7EB" /><text x={x(s)} y="150" fontSize="11" textAnchor="middle" fill="#6B7280">{s} s</text></g>)}
                <text x="84" y="40" fontSize="12" textAnchor="end" fontFamily="monospace">pruebas</text>{fila('pruebas', 24)}
                <text x="84" y="72" fontSize="12" textAnchor="end" fontFamily="monospace">imagen</text>{fila('imagen', 56)}
                <text x="84" y="116" fontSize="12" textAnchor="end">Render</text>
                <rect x={x(ini)} y="100" width={2.62 * DATOS.despliegue} height="24" fill="#EDE9FE" stroke="#3D008D" />
                <text x={x(ini + DATOS.despliegue / 2)} y="116" fontSize="11.5" textAnchor="middle" fill="#3D008D">construir, arrancar, /health: 2 min 26 s</text>
                <path d={`M${x(total)} 18 L${x(total)} 136`} stroke="#BE185D" strokeWidth="2" />
                <text x={x(total) - 4} y="14" fontSize="11.5" textAnchor="end" fill="#BE185D" fontWeight="700">en la URL: 3 min 25 s</text>
                {[['base', 'preparar la máquina'], ['instalar', 'instalar paquetes'], ['probar', 'comprobar'], ['entregar', 'la imagen que se entrega']].map(([c, t], i) => (
                    <g key={c}><rect x={[92, 238, 372, 462][i]} y="172" width="12" height="12" fill={color[c]} /><text x={[92, 238, 372, 462][i] + 18} y="182" fontSize="11.5" fill="#374151">{t}</text></g>
                ))}
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. De la fusión de un PR a la URL. En <code>imagen</code>, los 26 segundos verdes incluyen construir la imagen de pruebas.</figcaption>
            <Fuente propia>a partir de la ejecución del 2026-12-16 en GitHub Actions y Render. Es una corrida: cada una tarda distinto</Fuente>
        </figure>
    );
};

/* Qué sobrevive a cada cambio de instancia. */
const QueSobrevive = () => {
    const cols = ['un despliegue', 'un reinicio', 'una suspensión'];
    const filas = [
        { n: 'El disco del servicio', d: 'donde SQLite guarda trm.db', v: [false, false, false] },
        { n: 'PostgreSQL de Render', d: 'otro servicio; vence a los 30 días', v: [true, true, true] },
        { n: 'La dirección', d: 'https://trm-api-dt0x.onrender.com', v: [true, true, true] },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 620 196" className="w-full h-auto" style={{ minWidth: 520 }} role="img"
                aria-label={'Qué sobrevive en el plan gratuito. ' + filas.map((f) => `${f.n}: ` + cols.map((c, i) => `${c}, ${f.v[i] ? 'sigue' : 'se pierde'}`).join('; ')).join('. ') + '.'}>
                {cols.map((c, i) => <text key={c} x={310 + 106 * i + 48} y="22" fontSize="12" textAnchor="middle" fontWeight="700" fill="#374151">{c}</text>)}
                {filas.map((f, k) => (
                    <g key={f.n}>
                        <text x="12" y={54 + 52 * k} fontSize="13" fontWeight="700" fill="#1F2937">{f.n}</text>
                        <text x="12" y={71 + 52 * k} fontSize="11" fill="#6B7280">{f.d}</text>
                        {f.v.map((si, i) => (
                            <g key={i}>
                                <rect x={310 + 106 * i} y={36 + 52 * k} width="96" height="42" rx="6" fill={si ? '#CCFBF1' : '#FEE2E2'} stroke={si ? '#0F766E' : '#B91C1C'} />
                                <text x={358 + 106 * i} y={61 + 52 * k} fontSize="12.5" textAnchor="middle" fontWeight="600" fill={si ? '#0F766E' : '#B91C1C'}>{si ? 'sigue' : 'se pierde'}</text>
                            </g>
                        ))}
                    </g>
                ))}
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. En el plan gratuito, lo que el servicio escribe en su disco no sobrevive a nada. La base está aparte.</figcaption>
            <Fuente k='render-doc-free' loc='«Local files lost on redeploy»'>las dos últimas filas, comprobadas con <code>trm-api</code> el 2026-12-16; la primera, según</Fuente>
        </figure>
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Qué puede fallar entre tu máquina y la URL pública, y quién se da cuenta?">
            <p>El 16 de diciembre de 2026, a las 10:20 de la mañana, se puso a propósito una palabra mala en la configuración de <code>trm-api</code>. El despliegue falló a los tres minutos y medio. Durante ese tiempo se le pidió al servicio la misma exposición 150 veces, con un segundo de pausa entre una y otra, y las 150 respondió bien: seguía atendiendo la versión anterior.</p>
            <p>Se repitió, y la última línea en rojo del registro pedía abrir un puerto. El puerto no era la causa. La causa estaba más arriba, en una línea sin color.</p>
            <p>Esta semana <code>trm-api</code> sale de tu máquina. Cada cambio pasa por varias comprobaciones antes de llegar a una dirección pública, y lo que aprendes es a saber en cuál se detuvo y por qué.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 12 · sesión de 4 horas. Lleva una cuenta de GitHub, una de Render en el plan gratuito, el repositorio de tu proyecto con el <code>Dockerfile</code> del capítulo 11, y <code>trm-api</code> en la etiqueta <code>cap-12</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>Plataforma como servicio: qué pone ella y qué pones tú (sección 2)</li>
                        <li>Integración continua con GitHub Actions (secciones 3 y 4)</li>
                        <li>La configuración en producción y en desarrollo (sección 5)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Conectar el repositorio a Render y desplegar (sección 5)</li>
                        <li>Darle a los datos un sitio donde no se pierdan (sección 6)</li>
                        <li>Leer el registro y diagnosticar un despliegue que falla (secciones 7 y 8)</li>
                        <li>El reto: tu proyecto, con una falla provocada (sección 8)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>Tu API en una dirección pública, con la integración continua en verde (sección 9)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 12)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0">La ruta <code>/health</code> (capítulo 5); la configuración por variables de entorno, con <code>Settings</code> (capítulo 8); las migraciones de Alembic (capítulo 9); la suite, la cobertura y las mutaciones (capítulo 10), y la imagen, con <code>PORT</code> y <code>exec</code> (capítulo 11). Aquí se usan sin volver a explicarlos.</p>
        </Box>

        <Box type="info" label="Lo que cambia en trm-api">
            <p className="mb-0"><code>cap-12</code> agrega <code>.github/workflows/ci.yml</code>, <code>render.yaml</code>, <code>src/registros.py</code> y la ruta <code>GET /</code>. En <code>requirements.txt</code> entra <code>psycopg[binary]</code>, el driver de PostgreSQL. El repositorio es público: <a href="https://github.com/JotaMao1985/trm-api" target="_blank" rel="noopener">github.com/JotaMao1985/trm-api</a>. El servicio quedó en <a href="https://trm-api-dt0x.onrender.com/docs" target="_blank" rel="noopener">trm-api-dt0x.onrender.com</a>, en un plan gratuito cuya base vence a los 30 días: cuando leas esto, puede que ya no responda.</p>
        </Box>

        <Box type="tip" label="Si no puedes abrir una cuenta en Render">
            <p className="mb-0">Las secciones 3 y 4 solo necesitan GitHub. Lo de Render se puede hacer casi todo en tu máquina, con Docker: la imagen con <code>PORT=10000</code>, un PostgreSQL en otro contenedor y la misma configuración inválida. Faltan el relevo entre versiones, la suspensión y volver atrás, que son de la plataforma. Estos son los comandos, desde la carpeta de <code>trm-api</code>:</p>
        </Box>
        <Accordion items={[{ titulo: 'El servicio y su base, sin Render', contenido: (<><CodeBlock lang="shell" code={CODIGO_SIN_RENDER} /><p>Con <code>docker stop trm-pg</code> se cae la base (sección 6). Para la configuración inválida basta la imagen sola, con <code>-e TRM_NIVEL_LOG=VERBOSE</code> (sección 8). La contraseña está a la vista porque es de una base de práctica que vas a borrar.</p></>) }]} />
    </div>
);

/* ------------------------------------------------------------ 2. La plataforma */

const PlataformaSection = () => (
    <div className="prose-lp">
        <h3>Plataforma como servicio</h3>
        <p>El instituto de estándares de Estados Unidos, el NIST, la define por lo que cada quien controla. En una <strong>plataforma como servicio</strong> (PaaS) despliegas aplicaciones tuyas en una infraestructura ajena. No administras la red, los servidores, el sistema operativo ni el almacenamiento; sí controlas la aplicación y, a veces, la configuración del entorno donde corre <Cita k='mell2011nist' loc='§2, «Platform as a Service (PaaS)»' />. Render es una de ellas, y es la que usa el curso.</p>
        <p>Para <code>trm-api</code>, el reparto es este:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Lo que hace falta</th><th>Quién lo pone</th><th>Dónde está escrito</th></tr></thead>
                <tbody>
                    <tr><td>La máquina, la red y la dirección con HTTPS</td><td>Render</td><td>En ningún archivo tuyo</td></tr>
                    <tr><td>El sistema, Python y los paquetes</td><td>Tú, en la imagen</td><td><code>Dockerfile</code> y <code>requirements.lock</code></td></tr>
                    <tr><td>Construir esa imagen y guardarla</td><td>Render, en un registro privado <Cita k='render-doc-docker' loc='«Building from a Dockerfile»' /></td><td>Se lo pide <code>render.yaml</code></td></tr>
                    <tr><td>El puerto y la base de datos a usar</td><td>Render da los valores; tú los lees</td><td><code>render.yaml</code>, el <code>CMD</code> del <code>Dockerfile</code> y <code>src/config.py</code></td></tr>
                    <tr><td>Que el código funcione</td><td>Tú</td><td><code>tests/</code> y <code>ci.yml</code></td></tr>
                    <tr><td>Cambiar una versión por otra sin cortar</td><td>Render, si tu <code>/health</code> dice cuándo ya puede atender</td><td><code>src/routers/salud.py</code></td></tr>
                    <tr><td>Que los datos no se pierdan</td><td>Tú: la plataforma no avisa</td><td>Sección 6</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con criterio del docente, sobre <code>trm-api</code> en <code>cap-12</code></Fuente>

        <h3>El recorrido</h3>
        <p>Antes de la figura, cuatro palabras que el capítulo usa todo el tiempo:</p>
        <ul>
            <li><strong>Pull request (PR).</strong> La propuesta de llevar los commits de una rama a otra, casi siempre a <code>main</code>. En GitHub es una página que muestra las diferencias, donde se comentan, y tiene un botón para <em>fusionarlas</em>.</li>
            <li><strong>Flujo</strong> (<em>workflow</em>). Un archivo YAML del repositorio que le dice a GitHub qué trabajos correr, y con qué evento <Cita k='github-doc-actions' loc='«Workflows»' />.</li>
            <li><strong>Check.</strong> El resultado de cada trabajo, que GitHub pone al lado del commit y en el pull request: verde si pasó, rojo si falló.</li>
            <li><strong>CI</strong>, integración continua. En este capítulo, correr la suite sola con cada cambio. La sección 3 explica por qué es más que eso.</li>
        </ul>
        <RecorridoDelCommit />
        <p>Las estaciones 2 y 3 son de GitHub y las 4 y 5, de Render. Cada una detecta errores que la anterior no puede ver: la CI no sabe qué configuración pusiste en Render, y Render no sabe si tu cálculo está bien. La última estación no tiene a nadie después. Un error que llega hasta ahí lo descubres en el registro o te lo cuenta alguien.</p>

        <h3>Lo que cuesta no pagar</h3>
        <p>El plan gratuito alcanza para aprender y para entregar. La propia documentación pide no usarlo en producción <Cita k='render-doc-free' loc='introducción' />. Estas son las condiciones que vas a notar:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Condición</th><th>Qué vas a ver</th></tr></thead>
                <tbody>
                    <tr><td>El servicio se suspende tras 15 minutos sin tráfico y tarda cerca de un minuto en volver <Cita k='render-doc-free' loc='«Spinning down on idle»' /></td><td>La primera petición de la mañana tarda mucho (sección 8)</td></tr>
                    <tr><td>0,1 CPU y 512 MB de memoria <Cita k='render-doc-blueprint' loc='«Essential fields», plan' /></td><td>Arrancar toma mucho más que en tu portátil</td></tr>
                    <tr><td>El disco del servicio se borra en cada despliegue, reinicio o suspensión <Cita k='render-doc-free' loc='«Local files lost on redeploy»' /></td><td>Con SQLite pierdes los datos (sección 6)</td></tr>
                    <tr><td>La base PostgreSQL vence a los 30 días de creada; hay 14 más para pasarla a un plan de pago, y después se borra. Una por espacio de trabajo, sin copias de seguridad <Cita k='render-doc-free' loc='«Single-instance limit», «30-day limit», «Other limitations»' /></td><td>Si la creas hoy, apunta la fecha</td></tr>
                    <tr><td>Sin consola dentro del servicio <Cita k='render-doc-free' loc='«Other limitations»' /></td><td>No puedes entrar a mirar: te queda el registro</td></tr>
                    <tr><td>750 horas al mes entre todos tus servicios gratuitos; suspendidos no gastan <Cita k='render-doc-free' loc='«Free instance hours»' /></td><td>Un servicio despierto todo el mes usa unas 744</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la documentación de Render citada en cada fila</Fuente>
        <p>Son condiciones consultadas el 16 de diciembre de 2026, y cambian. Revísalas antes de la entrega.</p>
        <p>El efecto de la CPU se midió en local, limitando el contenedor con <code>docker run --cpus --memory</code>: la primera respuesta de <code>trm-api</code> llegó a los 1,2 segundos sin límites, a los 2,4 con media CPU y a los 16 con 0,1 CPU, estas dos con 512 MB de memoria.</p>
        <Fuente propia>mediana de cinco arranques por condición, el 2026-12-17, en un Mac arm64. El procesador de Render es otro</Fuente>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Tu proyecto ya responde en Render. El profesor lo abre un lunes a las 7 de la mañana y la página tarda casi un minuto; las siguientes peticiones son rápidas. ¿Qué pasó?</>}
            opciones={[
                { texto: 'El cálculo es lento la primera vez y hay que optimizarlo con NumPy', correcta: false },
                { texto: 'El servicio estaba suspendido por falta de tráfico y tuvo que arrancar', correcta: true, justificacion: 'En el plan gratuito, quince minutos sin peticiones lo suspenden. La primera que llega lo despierta y espera el arranque completo. Para una demo, abre /health unos minutos antes.' },
                { texto: 'Render volvió a construir la imagen, porque el fin de semana venció la anterior', correcta: false },
                { texto: 'La base de datos venció y PostgreSQL la estaba creando de nuevo desde cero', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 3. La CI */

const CiSection = () => (
    <div className="prose-lp">
        <h3>La suite, en una máquina que no es la tuya</h3>
        <p>Martin Fowler define la integración continua por lo que hace un equipo, no por una herramienta: cada persona junta sus cambios con los de los demás al menos una vez al día, y una construcción automática, con pruebas, revisa cada integración para encontrar los errores pronto <Cita k='fowler2024ci' loc='«Continuous Integration», introducción' />. GitHub Actions pone la parte automática. La otra la pones tú: una rama que vive tres semanas no está integrada, aunque su CI esté en verde.</p>
        <p>La configuración es un archivo del repositorio. El de <code>trm-api</code>:</p>
        <CodeBlock title=".github/workflows/ci.yml" lang="yaml" code={CODIGO_CI} />
        <p>De arriba abajo:</p>
        <ul>
            <li><strong><code>on</code></strong> dice qué lo dispara: cada push a cualquier rama, cada pull request y un botón, que es lo que agrega <code>workflow_dispatch</code> <Cita k='github-doc-events' loc='«push», «pull_request», «workflow_dispatch»' />.</li>
            <li><strong><code>permissions</code></strong> deja la credencial que GitHub le da al trabajo con permiso para leer el contenido del repositorio y nada más. Es lo que recomienda su guía de seguridad: leer por defecto, y subir el permiso solo donde haga falta <Cita k='github-doc-secure-use' loc='«Use secrets for sensitive information», «Principle of least privilege»' />.</li>
            <li><strong><code>jobs</code></strong> son dos, <code>pruebas</code> e <code>imagen</code>. Si no declaras que uno depende del otro, corren a la vez <Cita k='github-doc-actions' loc='«Jobs»' />.</li>
            <li><strong><code>runs-on</code></strong> pide la máquina. Cada corrida estrena una máquina virtual <Cita k='github-doc-actions' loc='«Runners»' />: no están ni tus paquetes ni tu <code>.env</code>. <code>ubuntu-24.04</code> nombra la versión, porque la etiqueta <code>ubuntu-latest</code> cambia de sistema con el tiempo.</li>
            <li><strong><code>uses</code></strong> corre una acción ya hecha, y <strong><code>run</code></strong>, un comando. La primera de cada trabajo trae el repositorio: sin ella, la carpeta está vacía.</li>
            <li><strong><code>services</code></strong> levanta un contenedor de PostgreSQL al lado del trabajo, que lo encuentra en <code>localhost</code> por el puerto que se publica <Cita k='github-doc-postgres-service' loc='«Running jobs directly on the runner machine»' />. Su contraseña está a la vista porque esa base dura lo que dura el trabajo y nadie más llega a ella.</li>
        </ul>

        <h3>Por qué dos trabajos</h3>
        <p><code>pruebas</code> revisa el código. <code>imagen</code> revisa el <code>Dockerfile</code> del capítulo 11: construye la etapa <code>pruebas</code> y corre la suite adentro; después construye la imagen que se entrega y la levanta con <code>PORT=10000</code> hasta que <code>/health</code> responda. Un <code>Dockerfile</code> que olvide copiar <code>migraciones/</code> pasa el primero y falla el segundo.</p>
        <p>El paso de PostgreSQL existe porque producción usa esa base y tu portátil, SQLite. El manifiesto <em>Twelve-Factor</em> desaconseja esa diferencia, y pone de ejemplo justo este par: pequeñas incompatibilidades hacen que un código probado falle en producción <Cita k='wiggins-twelvefactor' loc='factor X, «Dev/prod parity»' />. <code>trm-api</code> la conserva, porque SQLite no pide instalar nada, y la vigila: las seis pruebas que usan migraciones corren también en PostgreSQL 16.</p>
        <p>De paso se paga una deuda del capítulo 10. La cobertura marcaba una rama sin recorrer en <code>src/db/sesion.py</code>, la del motor que no es SQLite. Con este paso se recorre: el archivo pasa del 93 al 100 %, y el total queda en 98,9 %.</p>
        <Fuente propia>a partir de la ejecución del 2026-12-16, con los mismos comandos de <code>ci.yml</code></Fuente>
        <p><code>--cov-fail-under=95</code> pone la CI en rojo si la cobertura baja de ahí. Avisa cuando alguien agrega código sin probar. No dice si las pruebas detectan errores: para eso estaban las mutaciones.</p>

        <h3>Cuánto tarda</h3>
        <DeLaFusionALaUrl />
        <p>En esa corrida, instalar los paquetes y preparar PostgreSQL tomó más que correr las pruebas. <code>cache: pip</code> guarda lo descargado de una corrida a otra: la primera vez, sin nada guardado, <code>pip install</code> tardó 19 segundos; las siguientes sobre <code>main</code>, 14 y 13.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Agregas <code>scipy</code> a <code>requirements.txt</code>, con su versión fijada, y lo usas en <code>src/serie.py</code>. Olvidas regenerar <code>requirements.lock</code>. En tu máquina corres solo <code>pytest tests/test_serie.py</code>, pasa, y subes el cambio. ¿Qué pasa en la CI?</>}
            opciones={[
                { texto: 'Los dos trabajos pasan, porque los dos leen requirements.txt', correcta: false },
                { texto: 'Falla pruebas, porque la máquina de GitHub no trae scipy instalado de fábrica', correcta: false },
                { texto: 'Los dos trabajos fallan: test_entorno.py compara con el lock', correcta: true, justificacion: 'La prueba test_el_lock_se_regenero, del capítulo 11, revisa que cada versión fijada en requirements.txt esté igual en requirements.lock, y corre en los dos trabajos. También habría fallado en tu máquina si corrías la suite completa. Sin esa prueba fallaría solo imagen, al levantar el servicio: la etapa servicio instala lo que dice el lock, y no habría scipy.' },
                { texto: 'Fallan los dos, pero solo si alguien abre un pull request hacia main', correcta: false },
            ]}
        /></Ejercicio>

        <Box type="warn" label="¿En quién confías cuando escribes uses?">
            <p>Una acción es código de otra persona que corre con tu credencial. La etiqueta <code>v7</code> se puede mover a otro commit; el SHA completo, los 40 caracteres que identifican uno solo, no. La guía de GitHub recomienda un archivo de bloqueo para las acciones, la misma idea del que ya tienes para los paquetes. Sin él, fijarlas por SHA, y usar una etiqueta solo si confías en quien la publica <Cita k='github-doc-secure-use' loc='«Using third-party actions»' />. <code>trm-api</code> usa solo dos, las dos de GitHub, y se queda con la etiqueta. Si agregas una de terceros, fíjala.</p>
        </Box>
        <Box type="tip" label="¿Cuesta?">
            <p className="mb-0">En un repositorio público, las máquinas corrientes de GitHub son gratuitas. En uno privado se descuentan de un cupo mensual, que hoy se expresa en dinero y no en minutos: 12 dólares en la cuenta gratuita <Cita k='github-doc-billing-actions' loc='«Included compute usage and storage»' />.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 4. Un cambio en rojo */

const RojoSection = () => (
    <div className="prose-lp">
        <h3>Una mutación del capítulo 10, en un pull request</h3>
        <p>Para saber si la CI sirve hay que verla fallar. En una rama se cambió una letra, la <code>p</code> que convierte la desviación muestral en la poblacional, y se abrió un pull request. La rama se crea con <code>git switch -c</code> y se sube con <code>git push -u origin</code>; GitHub responde con el enlace para abrirlo. Este es el cambio:</p>
        <CodeBlock title="src/serie.py" lang="text" code={CODIGO_PR_ROJO} />
        <p>El programa corre, los tipos están bien y el resultado es un número razonable. La CI tardó cerca de un minuto en rechazarlo, en los dos trabajos:</p>
        <CodeBlock lang="shell" code={SALIDA_PR_ROJO} />
        <p>En el trabajo <code>imagen</code> quedaron dos pasos en rojo. Se lee el primero. El otro, que pide el registro del contenedor, falló porque el contenedor del servicio nunca se creó: es una consecuencia.</p>
        <p>En el pull request se ven <em>cuatro</em> checks y no dos, porque el flujo corre con <code>push</code> y con <code>pull_request</code>. No son iguales. El primero prueba tu rama. El segundo prueba un commit que GitHub fabrica, el que resultaría de fusionar tu rama con <code>main</code> <Cita k='github-doc-events' loc='«How the merge branch affects your workflow»' />. Puede fallar solo el segundo: tu cambio está bien, el que otra persona ya fusionó también, y juntos se rompen.</p>

        <h3>Que el rojo detenga algo</h3>
        <p>Una CI en rojo no impide nada por sí sola: es un aviso. En <code>trm-api</code> la detienen dos puertas, y cubren cosas distintas.</p>
        <p><strong>La puerta de GitHub.</strong> Una regla sobre <code>main</code> exige que los cambios lleguen por pull request y con <code>pruebas</code> e <code>imagen</code> en verde. Con ella, el pull request quedó bloqueado, y tampoco sirvió saltárselo:</p>
        <CodeBlock lang="shell" code={SALIDA_PUSH} />
        <p>Lo intentó el dueño del repositorio. Ese detalle no viene solo: en la protección de ramas clásica, las restricciones no se aplican por defecto a quien administra el repositorio <Cita k='github-doc-protected-branches' loc='«Do not allow bypassing the above settings»' />. <code>trm-api</code> usa un <em>ruleset</em>, y en él se elige quién puede saltarse la regla <Cita k='github-doc-rulesets' loc='«About rulesets»' />. Aquí, nadie. Los dos están disponibles gratis en repositorios públicos; en uno privado hace falta un plan de pago <Cita k='github-doc-protected-branches' loc='nota inicial' /> <Cita k='github-doc-rulesets' loc='nota inicial' />.</p>
        <p><strong>La puerta de Render.</strong> Por defecto, Render despliega apenas llega un commit a la rama, sin mirar la CI. Con <code>autoDeployTrigger: checksPass</code>, despliega solo si los checks de la rama pasan <Cita k='render-doc-blueprint' loc='«autoDeployTrigger»' />. En el panel de <code>trm-api</code> quedó como «After CI Checks Pass»: espera a que todos los checks terminen, y no despliega si alguno falla o si no encuentra ninguno <Cita k='render-doc-deploys' loc='«Integrating with CI»' />.</p>

        <Comparador
            titulo="Una puerta o la otra"
            enunciado={<>Dos proyectos tienen la misma CI, y cada uno puso una sola puerta. En los dos, la dueña del repositorio hace <code>git push origin main</code> con un cambio que pone la CI en rojo.</>}
            lang="text"
            a={{ etiqueta: 'Proyecto A', codigo: 'GitHub: protección clásica de main,\n        con la opción por defecto para administradores\nRender: On Commit' }}
            b={{ etiqueta: 'Proyecto B', codigo: 'GitHub: main sin ninguna regla\n\nRender: After CI Checks Pass' }}
            pregunta={<>¿Qué versión atiende la URL de cada uno diez minutos después?</>}
            opciones={[
                { texto: 'En los dos, la versión anterior: la CI en rojo detiene el despliegue', correcta: false },
                { texto: 'En A, la versión rota; en B, la anterior, aunque main quedó rota', correcta: true, justificacion: 'La protección clásica no obliga a quien administra el repositorio, y On Commit no mira la CI. En B el push también entra, pero Render espera los checks y no despliega. Por eso trm-api tiene las dos puertas.' },
                { texto: 'En A, la anterior; en B, la rota, porque main no tiene ninguna regla', correcta: false },
                { texto: 'En los dos, la rota: un push directo a main se despliega siempre, pase lo que pase', correcta: false },
            ]}
        />

        <Box type="warn" label="Un check omitido cuenta como aprobado">
            <p className="mb-0">GitHub da por cumplido un check obligatorio si terminó bien, si es neutral o si se omitió <Cita k='github-doc-protected-branches' loc='«Require status checks before merging»' />, y Render hace lo mismo <Cita k='render-doc-deploys' loc='«Integrating with CI»' />. Un <code>if:</code> mal escrito que salte el trabajo <code>pruebas</code> abre las dos puertas. Con un <code>[skip ci]</code> en el mensaje del commit pasa lo contrario: el flujo no corre, el check queda pendiente y el pull request, bloqueado <Cita k='github-doc-required-checks' loc='«Handling skipped but required checks»' />.</p>
        </Box>

        <h3>Entrega continua y despliegue continuo</h3>
        <p>Suenan igual y difieren en quién aprieta el botón. Con <strong>entrega continua</strong>, el programa está siempre en condiciones de salir a producción, y alguien decide cuándo. Con <strong>despliegue continuo</strong>, cada cambio que pasa las comprobaciones sale solo <Cita k='fowler2013cd' loc='nota sobre «Continuous Deployment»' />. <code>trm-api</code> hace lo segundo: quien fusiona un pull request está publicando.</p>
    </div>
);

/* ------------------------------------------------------------ 5. Configurar y desplegar */

const DespliegueSection = () => (
    <div className="prose-lp">
        <h3>El mismo código, tres configuraciones</h3>
        <p>El capítulo 8 sacó del código lo que cambia entre despliegues. Aquí se ve para qué. Ningún archivo de <code>src/</code> pregunta «¿estoy en producción?»:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Variable</th><th>Tu máquina</th><th>La CI</th><th>Render</th></tr></thead>
                <tbody>
                    <tr><td><code>DATABASE_URL</code></td><td>Sin definir: <code>sqlite:///trm.db</code></td><td>SQLite temporal; PostgreSQL en el último paso, con <code>URL_PRUEBAS</code></td><td>La de <code>trm-db</code>, tomada de la base</td></tr>
                    <tr><td><code>PORT</code></td><td>Sin definir: 8000</td><td>10000, en el trabajo <code>imagen</code></td><td>10000 por defecto</td></tr>
                    <tr><td><code>WEB_CONCURRENCY</code></td><td>Sin definir: un proceso</td><td>Sin definir</td><td>1, escrita en <code>render.yaml</code></td></tr>
                    <tr><td><code>TRM_NIVEL_LOG</code></td><td><code>DEBUG</code> si quieres</td><td>Sin definir: <code>INFO</code></td><td>Sin definir: <code>INFO</code></td></tr>
                    <tr><td>De dónde sale</td><td><code>.env</code>, fuera de git</td><td><code>ci.yml</code></td><td><code>render.yaml</code> y el panel</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de <code>trm-api</code> en <code>cap-12</code></Fuente>
        <p>Cada variable se decide por separado. El manifiesto <em>Twelve-Factor</em> desaconseja agruparlas bajo nombres como «desarrollo» o «producción», porque cada despliegue nuevo termina pidiendo otro grupo <Cita k='wiggins-twelvefactor' loc='factor III, «Config»' />.</p>

        <h3>Lo que Render tiene que crear</h3>
        <p>Se puede llenar un formulario en el panel o escribirlo en un archivo, que Render llama <em>Blueprint</em>. El archivo se versiona, se revisa en un pull request y permite crear lo mismo otra vez:</p>
        <CodeBlock title="render.yaml" lang="yaml" code={CODIGO_RENDER} />
        <p>Los campos son los del panel, con otro nombre:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>En <code>render.yaml</code></th><th>En el panel</th><th>Por qué así</th></tr></thead>
                <tbody>
                    <tr><td><code>runtime: docker</code></td><td>Language: Docker</td><td>Usa tu <code>Dockerfile</code> y su última etapa, <code>servicio</code></td></tr>
                    <tr><td><code>healthCheckPath</code></td><td>Health Checks</td><td>Sin una ruta, Render solo comprueba que un puerto acepte conexiones <Cita k='render-doc-health-checks' loc='introducción, «Success criteria»' /></td></tr>
                    <tr><td><code>autoDeployTrigger</code></td><td>Auto-Deploy</td><td>La puerta de la sección 4</td></tr>
                    <tr><td><code>fromDatabase</code></td><td>Copiar la «Internal Database URL»</td><td>La contraseña no pasa por tus manos ni por git</td></tr>
                    <tr><td><code>region</code>, dos veces</td><td>Region</td><td>La URL interna solo sirve dentro de la misma región <Cita k='render-doc-postgres' loc='«Internal connections»' /></td></tr>
                    <tr><td><code>ipAllowList: []</code></td><td>Inbound IP rules</td><td>Por defecto, la base acepta conexiones desde cualquier dirección, si traen credenciales válidas <Cita k='render-doc-postgres' loc='«Restricting external access»' /></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de <code>render.yaml</code> y del panel de Render, con la documentación citada en cada fila</Fuente>
        <p><code>WEB_CONCURRENCY</code> es una variable que uvicorn lee: cuántos procesos atienden. Render la define por su cuenta según la CPU del plan <Cita k='render-doc-env-vars' loc='«All runtimes», WEB_CONCURRENCY' />. Fijarla en 1 la vuelve una decisión tuya. Con 2, en local, la memoria de <code>trm-api</code> pasó de 79 a 189 MiB, y el plan da 512 MB.</p>
        <p>El puerto no hizo falta tocarlo. Render exige escuchar en <code>0.0.0.0</code> y recomienda hacerlo en el puerto que diga <code>PORT</code>, que vale 10000 si no lo cambias <Cita k='render-doc-web-services' loc='«Port binding»' />. El <code>CMD</code> del capítulo 11 ya hacía las dos cosas.</p>

        <Box type="warn" label="Los secretos">
            <p><code>render.yaml</code> va a un repositorio público, así que no lleva ninguno. Para una clave que solo tú conoces se escribe el nombre con <code>sync: false</code>, y Render pide el valor en el panel al crear el Blueprint; si la agregas después, la pones a mano en el servicio <Cita k='render-doc-blueprint' loc='«Prompting for secret values»' />. En GitHub van en los <em>secrets</em> del repositorio, con una advertencia de su propia guía: quien puede escribir en el repositorio puede leerlos todos <Cita k='github-doc-secure-use' loc='«Use secrets for sensitive information»' />.</p>
            <p className="mb-0">Si una clave llegó a git, lo primero es revocarla. Cuando ya no sirve, casi nunca hace falta reescribir la historia <Cita k='github-doc-sensitive-data' loc='«About removing sensitive data from a repository»' />. Borrar el archivo en otro commit no arregla nada: la clave sigue en los anteriores.</p>
        </Box>

        <h3>El primer despliegue</h3>
        <p>En el panel de Render: <strong>New → Blueprint</strong>, se elige el repositorio, se revisa lo que va a crear y se confirma. La primera vez pide instalar su aplicación en tu cuenta de GitHub; dale acceso solo al repositorio que vas a desplegar. El servicio quedó en línea en 1 minuto y 25 segundos, menos que el despliegue de la Figura 2, que además tuvo que relevar a otra instancia.</p>
        <p>La dirección no fue la esperada. El nombre <code>trm-api</code> ya estaba tomado, y Render le agregó unas letras: <code>trm-api-dt0x.onrender.com</code>. Ese día, la dirección sin esas letras también respondía 200 en <code>/health</code>, y 404 en <code>/trm/ultima</code>: era otro servicio. Un 200 dice que hay <em>un</em> servicio. Para saber si es el tuyo, pide algo que solo el tuyo sabe responder:</p>
        <CodeBlock lang="shell" code={SALIDA_COMPARAR} />
        <p>Es el <code>comparar.py</code> del capítulo 11, ahora entre la imagen local con SQLite y Render con PostgreSQL, las dos con la base vacía: 0 respuestas distintas de 9. El capítulo 10 dejó pendientes las pruebas de punta a punta hasta que hubiera un servicio desplegado. Esta es una: pasa por la red, el puerto, la imagen, la base y la fuente de datos.</p>

        <h3>Ahora es público</h3>
        <p>Cualquiera que tenga la dirección puede usarla, y <code>trm-api</code> no pide contraseña: quien quiera puede crear exposiciones. Con datos inventados no importa; con datos de personas o de clientes no se despliega así. Esconder <code>/docs</code> no lo arregla: las rutas siguen donde estaban, y la guía de FastAPI advierte que eso no protege la API <Cita k='fastapi-doc-conditional-openapi' loc='«About security, APIs, and docs»' />.</p>
        <p>Publicar también obliga con la fuente. La TRM se distribuye con licencia CC BY-SA 4.0 <Cita k='sfc-trm-datos' loc='metadatos del conjunto' />. Esa licencia exige dar crédito, enlazar la licencia e indicar si hubo cambios <Cita k='cc-by-sa-40' loc='sección 3(a)' />. Una API no tiene pie de página, así que <code>trm-api</code> lo responde en <code>GET /</code>: qué datos usa, quién los publica, con qué licencia y qué se les hizo.</p>

        <TablaTraza
            titulo="Traza: ¿quién se mueve?"
            enunciado={<>Con <code>trm-api</code> como está configurado, di para cada acción si corre la CI y si Render despliega. Responde <code>sí</code> o <code>no</code>.</>}
            codigo={`on: push, pull_request, workflow_dispatch   # ci.yml
autoDeployTrigger: checksPass               # render.yaml
main: solo por pull request, con los dos checks en verde`}
            lang="text"
            columnas={[
                { clave: 'accion', titulo: 'Lo que haces' },
                { clave: 'ci', titulo: '¿Corre la CI?' },
                { clave: 'render', titulo: '¿Despliega Render?' },
            ]}
            ocultas={['ci', 'render']}
            filas={[
                { accion: 'push a una rama, con la suite en verde', ci: 'sí', render: 'no' },
                { accion: 'fusionas el pull request en main', ci: 'sí', render: 'sí' },
                { accion: 'git push origin main, sin pull request', ci: 'no', render: 'no' },
                { accion: 'cambias una variable en el panel y eliges «Save and deploy»', ci: 'no', render: 'sí' },
            ]}
            pista="Render solo mira main. Y hay un camino a producción que no pasa por git ni por la CI."
        />
        <p>La última fila es el punto ciego de todo el recorrido: un valor escrito en el panel llega a producción sin que nada lo pruebe. La sección 8 hace justo eso.</p>
    </div>
);

/* ------------------------------------------------------------ 6. Los datos */

const DatosSection = () => (
    <div className="prose-lp">
        <h3>Perderlos primero</h3>
        <p>El capítulo 11 guardó la base en un volumen. En el plan gratuito no hay volúmenes: los discos que persisten son de los planes de pago <Cita k='render-doc-free' loc='«Local files lost on redeploy»' />. La prueba se puede hacer en tu máquina: crea una exposición, borra el contenedor y levanta otro, que es lo que hace un despliegue.</p>
        <CodeBlock lang="shell" code={SALIDA_DATOS} />
        <p>Con SQLite, el servicio nuevo responde 200 y una lista vacía. No hay ningún error que leer. Y no hace falta desplegar para que pase:</p>
        <QueSobrevive />
        <p>La suspensión es la más traicionera. Guardas datos el viernes, nadie toca nada y el lunes no están.</p>

        <h3>Una base aparte</h3>
        <p>La solución es que los datos vivan en otro servicio. <code>render.yaml</code> crea <code>trm-db</code>, un PostgreSQL 16, y le pasa su URL a <code>trm-api</code>. El código casi no cambió, porque desde el capítulo 9 la base se elige con <code>DATABASE_URL</code>. Hicieron falta dos cosas:</p>
        <ul>
            <li><strong>El driver.</strong> <code>psycopg[binary]</code> en <code>requirements.txt</code>, y el lock regenerado. La imagen pasó de 390 a 411 MB. Con una URL <code>postgresql://</code>, SQLAlchemy 2.1 usa psycopg <Cita k='sqlalchemy-doc-postgresql' loc='«psycopg»' />. Si te dan una que empieza por <code>postgres://</code>, cámbiale el comienzo: con esa, el servicio no arranca y el error es <code>NoSuchModuleError: Can't load plugin: sqlalchemy.dialects:postgres</code>.</li>
            <li><strong>Comprobar la conexión antes de usarla.</strong> El motor guarda conexiones abiertas para no pagar cada vez el costo de abrirlas. Con un archivo no importa. Con un servidor aparte, esa conexión pudo cortarse mientras nadie preguntaba, y la primera petición falla. <code>pool_pre_ping</code> la prueba al sacarla y, si está muerta, abre otra <Cita k='sqlalchemy-doc-pooling' loc='«Disconnect Handling - Pessimistic»' />:</li>
        </ul>
        <CodeBlock title="src/db/sesion.py (fragmento)" lang="python" code={CODIGO_SESION} />
        <Box type="warn" label="La base gratuita tiene fecha">
            <p className="mb-0"><code>trm-db</code> se creó el 16 de diciembre de 2026 y vence el 15 de enero de 2027. No tiene copias de seguridad. Crea la de tu proyecto cerca de la entrega, y no guardes ahí nada que no puedas volver a generar.</p>
        </Box>

        <h3>Quién migra</h3>
        <p>El <code>CMD</code> de la imagen corre <code>alembic upgrade head</code> antes de levantar uvicorn. Funciona porque hay una sola instancia. Con dos contenedores arrancando a la vez sobre una base vacía, en cinco de cinco intentos uno de los dos falló al migrar y se apagó:</p>
        <CodeBlock lang="shell" code={SALIDA_DOS_MIGRACIONES} />
        <p>La guía de FastAPI lo advierte: los pasos previos los debe correr un solo proceso, porque dos a la vez pueden estorbarse <Cita k='fastapi-doc-deploy-concepts' loc='«Previous Steps Before Starting»' />. Render tiene un sitio para eso, el <em>pre-deploy command</em>, que corre una vez por despliegue y solo existe en los planes de pago <Cita k='render-doc-deploys' loc='«Pre-deploy command»' />.</p>
        <p>Hay otra consecuencia. La instancia nueva migra mientras la anterior sigue atendiendo, así que durante unos segundos el código viejo usa el esquema nuevo. Agregar una tabla no le hace daño. Borrar una columna que todavía lee, sí: se hace en dos despliegues, primero el código que deja de usarla y después la migración.</p>

        <h3>¿Y si la base se cae?</h3>
        <p>En local se detuvo PostgreSQL con el servicio en marcha, se pidieron dos rutas y se volvió a levantar:</p>
        <CodeBlock lang="shell" code={SALIDA_BASE_CAIDA} />
        <p><code>/health</code> dice 200 con la base caída. Es una decisión, y va en contra de lo que sugiere Render: su documentación recomienda que esa ruta haga las comprobaciones de las que depende la operación, por ejemplo una consulta sencilla a la base <Cita k='render-doc-health-checks' loc='«HTTP health checks (web services only)»' />. <code>trm-api</code> no la sigue por lo que pasa después. Si la ruta falla durante 15 segundos, Render deja de enviar tráfico a la instancia, y a los 60 la reinicia <Cita k='render-doc-health-checks' loc='«Handling failures»' />. Con una sola instancia, eso tumba también las rutas que no usan la base, y reiniciar no arregla una base caída.</p>
        <p>Lo que se pierde es el aviso: nadie se entera por <code>/health</code>. Y lo que la recomendación protege al desplegar, una URL de base mal escrita, aquí lo detecta la migración del arranque. En tu proyecto puedes decidir lo contrario. Lo que tienes que poder es explicar qué pasa en cada caso.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>La base gratuita venció el domingo. Nadie ha desplegado nada y el servicio lleva toda la noche sin tráfico. El lunes alguien pide <code>/health</code>, que no consulta la base. ¿Qué pasa?</>}
            opciones={[
                { texto: 'Responde 200, porque esa ruta no toca la base', correcta: false },
                { texto: 'Responde 500, porque el motor no encuentra el servidor de PostgreSQL al sacar la conexión', correcta: false },
                { texto: 'No responde: al despertar corre la migración, y sin base falla', correcta: true, justificacion: 'El servicio estaba suspendido, así que esa petición lo arranca de nuevo, y el CMD empieza por alembic upgrade head. Quien pidió /health recibe un error o se cansa de esperar. Si el servicio hubiera estado despierto, habría respondido 200. Abajo hay algo parecido en local: una base que no existe.' },
                { texto: 'Responde 200 y crea una base nueva, vacía y con las tablas migradas', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'La imagen, arrancando sin su base', contenido: (<CodeBlock lang="shell" code={SALIDA_SIN_BASE} />) }]} />
    </div>
);

/* ------------------------------------------------------------ 7. El registro */

const RegistrosSection = () => (
    <div className="prose-lp">
        <h3>Lo único que queda cuando no puedes entrar</h3>
        <p>En tu máquina abres un depurador o pones un <code>print</code>. En el plan gratuito de Render no puedes entrar al servicio, así que lo que no quedó escrito no se sabe. El registro se escribe <em>antes</em> del problema.</p>
        <p>El manifiesto <em>Twelve-Factor</em> propone que la aplicación no se ocupe de dónde se guarda: cada proceso escribe sus eventos en la salida estándar, sin búfer, y el entorno los recoge <Cita k='wiggins-twelvefactor' loc='factor XI, «Logs»' />. <code>trm-api</code> lo hace con un archivo corto:</p>
        <CodeBlock title="src/registros.py" lang="python" code={CODIGO_REGISTROS} />
        <p>Con la imagen en marcha, sale esto:</p>
        <CodeBlock lang="shell" code={SALIDA_REGISTRO} />
        <p>Cada decisión responde a algo:</p>
        <ul>
            <li><strong>UTC.</strong> El <code>Formatter</code> de Python usa la hora local si no le cambias <code>converter</code> por <code>time.gmtime</code> <Cita k='python-doc-logging-lib' loc='«Formatter Objects», formatTime' />. Render agrega adelante su propia hora, en la zona de quien mira. Si una línea dice 10:36 y la otra 15:36, son el mismo momento.</li>
            <li><strong>Sin las sondas que salen bien.</strong> Render pregunta por <code>/health</code> cada pocos segundos <Cita k='render-doc-health-checks' loc='introducción' />. Escribirlas todas tapa lo demás. Una que falle sí se escribe.</li>
            <li><strong>Las dos primeras líneas tienen otra forma</strong> porque uvicorn las escribe antes de que el <code>lifespan</code> configure el registro. Alembic, que corre antes, tampoco pasa por ahí.</li>
            <li><strong>Sin búfer.</strong> El <code>Dockerfile</code> define <code>PYTHONUNBUFFERED=1</code>, que equivale a la opción <code>-u</code> <Cita k='python-doc-cmdline' loc='«PYTHONUNBUFFERED»' />. Sin ella, cuando la salida no va a una terminal, un <code>print</code> tarda en aparecer; las líneas de <code>logging</code>, no.</li>
        </ul>

        <h3>Los niveles</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Nivel</th><th>Para qué es</th><th>En <code>trm-api</code></th></tr></thead>
                <tbody>
                    <tr><td><code>DEBUG</code></td><td>El detalle que solo interesa a quien busca una falla</td><td>Nada propio todavía</td></tr>
                    <tr><td><code>INFO</code></td><td>Confirmar que todo funciona</td><td>Cada petición, también la que termina en 404 o 422, menos los <code>/health</code> que salen bien</td></tr>
                    <tr><td><code>WARNING</code></td><td>Pasó algo inesperado y el programa sigue</td><td>Un 422, con la ruta y la regla que no se cumplió</td></tr>
                    <tr><td><code>ERROR</code></td><td>El programa no pudo hacer algo</td><td>Un 500, con su traza</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente k='python-doc-logging-lib' loc='«Logging Levels»'>la tercera columna es propia; las otras dos, según</Fuente>
        <p><code>TRM_NIVEL_LOG</code> dice desde cuál se escribe lo de <code>trm-api</code>. Las líneas de uvicorn van aparte: con <code>ERROR</code>, las de cada petición siguieron saliendo. La variable está declarado en <code>Settings</code> como una lista cerrada, así que una palabra que no esté ahí impide arrancar. Es más brusco que ignorarla, y más barato que descubrir, en plena falla, que el nivel nunca cambió.</p>

        <h3>Lo que no se escribe</h3>
        <p>OWASP enumera lo que normalmente no va en un registro: contraseñas, tokens, cadenas de conexión a la base, datos personales sensibles y valores delicados que vayan en la dirección <Cita k='owasp-logging' loc='«Data to exclude»' />. Por eso la línea del 422 dice la ruta y la regla, y no el valor que llegó: podría ser cualquier cosa.</p>
        <p>Lo de la dirección es fácil de pasar por alto, y está en la salida de arriba: uvicorn escribe la dirección completa, con lo que va después del <code>?</code>. Una cédula en <code>/clientes?cedula=…</code> queda en el registro de cada petición. Los datos sensibles van en el cuerpo.</p>

        <h3>Leer una traza</h3>
        <p>Este es el registro de la base caída de la sección 6:</p>
        <CodeBlock lang="shell" code={SALIDA_BASE_REGISTRO} />
        <Fuente propia>a partir de la ejecución local del 2026-12-16; se cambió el nombre del contenedor de la base y se recortó la traza</Fuente>
        <p>Se lee de abajo hacia arriba. La última línea de la traza dice qué falló, y el resto, por dónde se llegó. Son 205 líneas que no hay que leer: basta buscar hacia arriba la última que sea de <em>tu</em> código. La línea siguiente, de la misma ruta, con 200, dice que el servicio se recuperó sin reiniciarse. Nada de esto se veía desde afuera: el cliente recibió un «Internal Server Error» y <code>/health</code> seguía en 200.</p>
        <p>Si tu cuenta de Render está en el plan Hobby, el gratuito, el registro se guarda siete días <Cita k='render-doc-logging' loc='«Retention period»' />. Si encuentras una falla que quieres explicar en la sustentación, cópiala ese mismo día.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Estas tres líneas salieron seguidas en el registro de un proyecto de seguros. ¿Qué puedes afirmar?<CodeBlock lang="shell" code={'2026-12-16T20:02:11Z INFO    uvicorn.access | 10.31.1.7:0 - "GET /polizas/8 HTTP/1.1" 200\n2026-12-16T20:02:14Z WARNING polizas.rechazos | POST /polizas: 1 rechazo(s) [\'greater_than\']\n2026-12-16T20:02:14Z INFO    uvicorn.access | 10.31.1.7:0 - "POST /polizas HTTP/1.1" 422'} /></>}
            opciones={[
                { texto: 'El servicio tiene un error al crear pólizas y hay que corregirlo antes de seguir', correcta: false },
                { texto: 'Un cliente envió un valor que no cumple una regla, y fue rechazado', correcta: true, justificacion: 'greater_than es la regla que no se cumplió, y 422 es la respuesta correcta a un dato inválido. El servicio hizo su trabajo: por eso es WARNING y no ERROR. Si aparecen cientos seguidas, lo que hay que revisar es la documentación o el cliente.' },
                { texto: 'La póliza 8 se creó dos veces y la segunda falló por estar repetida', correcta: false },
                { texto: 'La base de datos rechazó la póliza porque el valor no cabía en la columna', correcta: false },
            ]}
        /></Ejercicio>
        <Fuente propia>ejemplo ilustrativo, con el formato de <code>trm-api</code></Fuente>
    </div>
);

/* ------------------------------------------------------------ 8. Cuando sale mal */

const FallasSection = () => (
    <div className="prose-lp">
        <h3>El relevo</h3>
        <p>Un despliegue no apaga la versión vieja para encender la nueva. Render levanta la nueva al lado, la sondea, y solo cuando responde bien le pasa el tráfico. Si falla, la anterior sigue como si nada <Cita k='render-doc-deploys' loc='«Zero-downtime deploys»' />.</p>
        <OrdenaPasos
            titulo="De la fusión al relevo"
            enunciado={<>Ordena lo que pasa desde que fusionas un pull request de <code>trm-api</code>.</>}
            lang="text"
            pasos={[
                'Aparece un commit nuevo en main',
                'Los checks pruebas e imagen terminan en verde',
                'Render construye la etapa servicio del Dockerfile',
                'El contenedor nuevo corre alembic upgrade head',
                'uvicorn empieza a escuchar en 0.0.0.0:10000',
                'GET /health responde 200 en la instancia nueva',
                'Las peticiones pasan a la instancia nueva',
                'La instancia anterior recibe SIGTERM y termina',
            ]}
            pista="La versión anterior atiende hasta que la nueva demuestra que puede. Y migrar va antes de escuchar."
        />
        <p>Se ve en el registro. Al reiniciar el servicio desde el panel, durante unos segundos convivieron dos instancias, <code>w2klp</code> y <code>r6dpc</code>:</p>
        <CodeBlock title="Registro de Render, 16 de diciembre de 2026" lang="shell" code={REGISTRO_RELEVO} />
        <p>La vieja contesta su última petición, la nueva arranca, contesta la siguiente y la vieja se despide. Termina ordenadamente porque el <code>CMD</code> usa <code>exec</code> y uvicorn recibe la señal, como se vio en el capítulo 11. Aquí fueron cinco segundos, porque era un reinicio. En un despliegue, la documentación dice que Render espera 60 antes de apagar la anterior <Cita k='render-doc-deploys' loc='«Zero-downtime deploys»' />.</p>

        <h3>Un despliegue que no arranca</h3>
        <p>Ahora sí, la historia del comienzo. En el panel se creó la variable <code>TRM_NIVEL_LOG</code> con el valor <code>VERBOSE</code>, que no existe. No hubo commit, así que la CI no opinó.</p>
        <DetectaError
            titulo="¿Qué línea lo explica?"
            enunciado={<>Es el final del registro de ese despliegue en Render, con las líneas recortadas para que quepan. El panel resumió la falla como «Exited with status 1». <strong>Marca la línea que dice qué valor hay que cambiar.</strong></>}
            lang="text"
            lineas={REGISTRO_FALLIDO}
            lineaCorrecta={6}
            tipos={[
                'Red: el servicio escucha en un puerto distinto del que Render espera.',
                'Código: src/ tiene un error que la suite no detectó.',
                'Configuración: una variable tiene un valor que no se admite.',
                'Datos: la migración no encontró la base de PostgreSQL.',
            ]}
            tipoCorrecto={2}
            consecuencias={[
                'La URL respondió 502 hasta que se corrigió la variable.',
                'La URL siguió respondiendo, con la versión anterior.',
                'La URL respondió, pero sin la base de datos.',
                'Render volvió sola a la configuración anterior.',
            ]}
            consecuenciaCorrecta={1}
            explicacion={<>La línea del puerto es cierta, pero es una consecuencia: el proceso terminó antes de abrir ninguno. Render la escribió seis minutos después de la traza y en rojo; la traza no tenía color. Su guía pone entre las causas de ese mensaje que el servicio no abra ningún puerto <Cita k='render-doc-troubleshooting' loc='«Startup failures», «Port scan timeout reached»' />. Quien lee solo la última línea revisa <code>PORT</code> y <code>--host</code>, que estaban bien.</>}
            impacto={<>En el registro de un despliegue busca la <em>primera</em> falla, no el último mensaje. Dentro de la traza es al revés: la causa está al final, como en la sección 7. La misma guía aconseja empezar filtrando las líneas de nivel <code>error</code> <Cita k='render-doc-troubleshooting' loc='«1. Check the logs»' />: aquí la traza no tenía esa marca, así que mira también sin el filtro.</>}
        />
        <p>Antes de ese intento hubo otro idéntico en el que el panel no mostró ninguna traza: solo «Exited with status 1». No sabemos por qué. Cuando pase, hay una salida que no depende de la plataforma, correr en tu máquina la misma imagen con la misma variable:</p>
        <CodeBlock lang="shell" code={SALIDA_NIVEL_LOCAL} />
        <p>Para reproducirlo así hay que saber qué configuración tiene el servicio. Es otra razón para que esté en <code>render.yaml</code> y no solo en el panel.</p>

        <h3>Volver atrás</h3>
        <p>A veces la versión nueva arranca bien y está mal. Render guarda la imagen de los despliegues anteriores, y volver a una no la construye otra vez <Cita k='render-doc-rollbacks' loc='«Triggering a rollback»' />. Con <code>trm-api</code> tomó 31 segundos, contra los 2 minutos y 26 del despliegue de la Figura 2. Durante el cambio, 75 de 75 peticiones respondieron. Tres cosas que conviene saber antes de necesitarlo:</p>
        <ul>
            <li>En el plan gratuito solo se puede volver a los dos despliegues anteriores <Cita k='render-doc-free' loc='«Free web services»' />.</li>
            <li>Al hacerlo desde el panel, Render apaga los despliegues automáticos, para que el próximo commit no traiga de vuelta el problema <Cita k='render-doc-rollbacks' loc='«Reenabling automatic deploys»' />. Nadie te lo recuerda después: si fusionas y no pasa nada, mira ahí primero.</li>
            <li>Vuelve la imagen. La base no. Si la versión mala trajo una migración, la buena encuentra una base que no conoce, y con el <code>CMD</code> de <code>trm-api</code> no arranca:</li>
        </ul>
        <CodeBlock lang="shell" code={SALIDA_REVISION} />
        <Fuente propia>a partir de la ejecución local del 2026-12-16, con la revisión de la base cambiada a mano</Fuente>

        <h3>La primera petición de la mañana</h3>
        <p>Con el servicio en línea se esperaron 17 minutos sin hacerle peticiones, y después se le pidieron cuatro seguidas:</p>
        <CodeBlock lang="shell" code={SALIDA_SUSPENSION} />
        <p>La primera tardó 34 segundos y las otras, unas décimas. Render habla de cerca de un minuto, así que no cuentes con un valor fijo. Una parte de la espera es el arranque completo, con la migración: en local, con 0,1 de CPU y otro procesador, fueron unos 40 segundos. La exposición creada antes seguía ahí, porque está en PostgreSQL. Un cliente con un tiempo de espera de 10 segundos habría visto una falla en un servicio que estaba sano.</p>

        <Emparejamiento
            titulo="¿Dónde miras primero?"
            enunciado="Relaciona cada síntoma con el primer sitio donde buscarías."
            lang="text"
            etiquetaIzq="Lo que ves"
            etiquetaDer="Dónde miras"
            izquierda={[
                'El pull request tiene un check en rojo y no deja fusionar',
                'Los checks están en verde y el despliegue falló',
                'Fusionaste, la CI pasó y Render no hizo nada',
                '/exposiciones responde 500 y /health, 200',
                'Todo responde 200 y las listas están vacías',
            ]}
            derecha={[
                'El registro del servicio en marcha, a la hora de esa petición',
                'Auto-Deploy, en la configuración del servicio',
                'DATABASE_URL: ¿una base aparte o el disco?',
                'El primer paso en rojo de la corrida, en GitHub',
                'El registro de ese despliegue: la traza, antes del mensaje del puerto',
            ]}
            solucion={[3, 4, 1, 0, 2]}
        />

        <Ejercicio tipo="E8"><Reto
            titulo="Rómpelo para otro"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>El diagnóstico cita <em>una</em> línea del registro, y esa línea nombra la causa y no una consecuencia. «El puerto no abrió» casi siempre es una consecuencia.</li>
                    <li>Dice quién se habría enterado: la CI, el despliegue o un usuario. Una variable mal puesta no la ve la CI; un <code>Dockerfile</code> sin <code>migraciones/</code>, sí.</li>
                    <li>Dice qué respondió la URL durante la falla, con la evidencia de haberla pedido. En la variante local no hay relevo, y se explica qué habría hecho Render.</li>
                    <li>El arreglo está donde corresponde: en <code>render.yaml</code>, en el código o en una prueba nueva, y no solo en el panel.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En parejas. Cada quien elige una falla para su copia de <code>trm-api</code> o para su proyecto, y no dice cuál. Algunas ideas: una variable inválida, una URL que empieza por <code>postgres://</code>, <code>--host</code> borrado, <code>migraciones/</code> sin copiar, un paquete en <code>requirements.txt</code> que no está en el lock.</li>
                <li>La provoca y guarda el registro completo en <code>falla.txt</code>. Antes de entregarlo revisa que no tenga la contraseña de la base. Si no tienes Render, usa <code>docker run … 2&gt;&amp;1 | tee falla.txt</code>.</li>
                <li>Intercambian los archivos. Con solo el registro, cada quien escribe qué falló, qué línea lo dice, quién se habría enterado primero y cómo se arregla.</li>
                <li>Comparan con lo que de verdad se hizo. Si el diagnóstico no acertó, anoten qué línea del registro habría hecho falta, y agréguenla al servicio.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> <code>falla.txt</code> y <code>DIAGNOSTICO.md</code>, con las cuatro respuestas y la comparación final.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 9. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>El syllabus pone aquí un hito: tu API desplegada y accesible públicamente, con el flujo de integración continua en verde. Es lo que <code>trm-api</code> hizo en <code>cap-12</code>, ahora con tu dominio.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Un <code>ci.yml</code> que corra pytest en cada push, en una máquina limpia. Agrega lo que tu proyecto necesite que otro compruebe: los tipos, las migraciones en PostgreSQL, la imagen. Cada paso tiene que poder fallar por una razón distinta.</li>
            <li>Una regla sobre <code>main</code>, y un pull request en rojo que no se haya podido fusionar. Guárdalo: es la evidencia de que tu CI detecta algo.</li>
            <li>El servicio en Render, descrito en <code>render.yaml</code>, con la misma imagen del capítulo 11 y esperando a la CI para desplegar.</li>
            <li>Los datos en una base aparte. Si decides dejarlos en el disco, di qué se pierde y por qué en tu caso no importa.</li>
            <li>La comprobación de que la URL es la tuya y responde igual que tu máquina, con <code>comparar.py</code> adaptado a tus rutas.</li>
            <li>En el README: la URL, la insignia de la CI, la lista de variables sin sus valores y la fecha en que vence la base.</li>
            <li>La atribución de tus datos, en un sitio que el cliente de la API pueda leer, si la licencia la exige.</li>
        </ol>
        <p>Este trabajo es insumo del criterio 13 del proyecto integrador, que pide Docker, el despliegue con URL pública y la integración continua. Aquí no tiene puntaje propio.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <Box type="tip" label="El día de la entrega">
            <p className="mb-0">Abre la URL unos minutos antes, para que no esté suspendida. Comprueba que la base no haya vencido. Y ten lista la imagen en tu máquina: si la plataforma falla ese día, puedes mostrar lo mismo con Docker.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio, la URL pública y el enlace al pull request en rojo. La fecha la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: qué comprueba cada trabajo de tu CI, qué pasa con tus datos si el servicio se reinicia y cómo sabrías, a las tres de la mañana, por qué dejó de responder.</p>
    </div>
);

/* ------------------------------------------------------------ 10. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>De tu máquina a la URL</h3>
        <Pipeline steps={[
            { num: 1, title: 'Comprobar', desc: 'Cada push corre la suite en una máquina limpia, con el mismo motor de base de datos que producción' },
            { num: 2, title: 'Detener', desc: 'Dos puertas: la regla de main y Render esperando los checks' },
            { num: 3, title: 'Describir', desc: 'render.yaml dice qué se crea; los secretos se quedan fuera' },
            { num: 4, title: 'Separar los datos', desc: 'En una base aparte: el disco del servicio se borra' },
            { num: 5, title: 'Registrar', desc: 'Una línea por evento, en UTC, sin datos sensibles' },
            { num: 6, title: 'Diagnosticar', desc: 'La primera falla del registro, no la última' },
            { num: 7, title: 'Volver', desc: 'A la imagen anterior, sabiendo que la base no vuelve' },
        ]} />
        <p>A la pregunta del comienzo, quién se da cuenta, hay tres respuestas, y conviene que la falla caiga en las dos primeras. La CI ve los errores del código. El despliegue ve los de la configuración que impiden arrancar. Todo lo demás, un cálculo mal hecho que ninguna prueba cubre, una lista que amanece vacía, lo ve quien usa el servicio.</p>

        <h3>Puente al capítulo 13</h3>
        <p><code>trm-api</code> está en línea y calcula un VaR histórico. El capítulo 13 le agrega un modelo entrenado, y la tabla <code>registro_prediccion</code>, vacía desde el capítulo 9, empieza a recibir filas. Llega otro archivo que hay que llevar a producción, otra versión que puede no coincidir y una pregunta nueva: ¿cómo se entera alguien de que un modelo dejó de acertar, si responde 200 y no hay ninguna traza?</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Un pull request tiene verde el check de push y rojo el de pull_request, con el mismo ci.yml. ¿Qué lo explica?',
                opciones: [
                    { texto: 'La CI falla a veces por azar, y basta con volver a correrla', correcta: false },
                    { texto: 'El segundo prueba tu rama ya fusionada con main, y juntas fallan', correcta: true },
                    { texto: 'El segundo corre con otra versión de Python, la más reciente que haya', correcta: false },
                    { texto: 'El check de push solo revisa la sintaxis del archivo ci.yml', correcta: false },
                ],
                justificacion: 'Con pull_request, GitHub prueba el commit que resultaría de fusionar. Si otra persona cambió en main algo que tu rama usa, tu código solo pasa y el conjunto no.',
            },
            {
                pregunta: 'Desplegaste con SQLite y sin base aparte. El viernes guardas tres registros; el lunes la lista sale vacía, con 200. ¿Qué pasó?',
                opciones: [
                    { texto: 'El servicio se suspendió y arrancó con el disco de la imagen', correcta: true },
                    { texto: 'La base venció a los 30 días y Render la reemplazó por otra vacía', correcta: false },
                    { texto: 'La CI corrió el fin de semana y la suite borró las tablas de producción', correcta: false },
                    { texto: 'SQLite no guarda nada en el disco hasta que se llama a docker stop', correcta: false },
                ],
                justificacion: 'En el plan gratuito, quince minutos sin tráfico suspenden el servicio, y sus archivos locales se pierden. No hay error que leer: la base nueva existe, está migrada y no tiene filas.',
            },
            {
                pregunta: 'Un despliegue falla. El registro tiene una traza de Python y, seis minutos después, «Port scan timeout reached». ¿Por dónde empiezas?',
                opciones: [
                    { texto: 'Por el puerto: es el último mensaje, y Render lo marca en rojo', correcta: false },
                    { texto: 'Por reiniciar el servicio: un puerto ocupado se libera al reiniciar', correcta: false },
                    { texto: 'Por la traza: si el proceso terminó, nadie iba a abrir el puerto', correcta: true },
                    { texto: 'Por la CI: si la imagen no arranca, algún check tuvo que salir en rojo', correcta: false },
                ],
                justificacion: 'El mensaje del puerto es la consecuencia. Y la CI pudo estar en verde: no conoce las variables que pusiste en Render.',
            },
            {
                pregunta: 'Volviste al despliegue anterior desde el panel y el servicio se recuperó. Corriges, fusionas, la CI pasa y la URL no cambia. ¿Qué revisas?',
                opciones: [
                    { texto: 'Auto-Deploy: volver atrás lo dejó apagado', correcta: true },
                    { texto: 'El caché del navegador, que guarda la versión anterior', correcta: false },
                    { texto: 'El ci.yml: hay que agregarle un paso que despliegue', correcta: false },
                    { texto: 'La base: sigue en la versión anterior y bloquea el cambio', correcta: false },
                ],
                justificacion: 'Al volver atrás desde el panel, Render desactiva los despliegues automáticos para que el problema no regrese solo. Hay que encenderlos otra vez.',
            },
            {
                pregunta: 'Tu /health consulta la base, y Render la usa como sonda. La base se cae dos minutos. ¿Qué pasa con el servicio, que tiene una sola instancia?',
                opciones: [
                    { texto: 'Nada: las sondas solo se usan mientras dura un despliegue', correcta: false },
                    { texto: 'Solo fallan las rutas que usan la base; las demás siguen respondiendo', correcta: false },
                    { texto: 'Render vuelve a la versión anterior, que sí tenía la base en marcha', correcta: false },
                    { texto: 'Deja de recibir tráfico y se reinicia, sin que eso arregle la base', correcta: true },
                ],
                justificacion: 'A los 15 segundos de fallas seguidas Render deja de enviarle tráfico, y a los 60 reinicia la instancia. Con una sola, cae todo el servicio. Es el costo de que la sonda pregunte por la base; el beneficio es que alguien se entera.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://docs.github.com/en/actions/tutorials/build-and-test-code/python" target="_blank" rel="noopener">«Building and testing Python»</a>, de GitHub: compara su <code>ci.yml</code> con el tuyo y explica cada diferencia.</li>
            <li><a href="https://12factor.net/" target="_blank" rel="noopener">«The Twelve-Factor App»</a>: revisa tu proyecto contra los doce y anota cuáles no cumple, y si importa.</li>
        </ul>

        <Referencias />
    </div>
);
