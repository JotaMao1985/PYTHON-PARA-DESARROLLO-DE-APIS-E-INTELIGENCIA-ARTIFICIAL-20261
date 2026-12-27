---
modulo: ../../5_Python_para_APIS_Del_Modelo_al_Servicio_Web.html
agenda: si
duracion: 90
lema: "Un modelo que solo corre en su portátil no es un servicio: es una promesa."
---

<!--
  Semana 5 · Del modelo estadístico al servicio web. Hecha sobre el capítulo reescrito
  (trm-api en la etiqueta cap-05). 90 minutos de exposición; el resto de la sesión es la práctica
  de las secciones 3 (servidor mínimo) y 4 (la serie limpia como endpoints) y el reto de la 8.

  El arco:
  · La pregunta: su modelo valida los datos, pero solo dentro de su programa. ¿Qué falta para que
    otra persona le pregunte y reciba respuesta, también cuando llegan muchas preguntas a la vez?
  · Lo que hace falta: saber quién atiende (1), levantar la aplicación (2), escribir las rutas y
    decidir los códigos de estado de trm-api (3), ver qué pone el marco (4), no quedarse bloqueado
    esperando (5) y saber qué cambia al desplegar (6).
  · La respuesta, en el cierre: un servidor que escucha e importa la aplicación, rutas con tipos
    que validan, un código para cada falla y def o async def según lo que espera la ruta.

  Quedan en el material: los componentes interactivos CaminoPeticion y DePortatilAProduccion, la
  actividad de ordenar el primer arranque (§3), el esquema OpenAPI en detalle (§4), los guiones de
  medición (§6), el emparejamiento def o async def (§6), gunicorn con uvicorn.workers (§7) y las
  referencias para practicar (§9).
-->

## Su modelo valida los datos, pero nadie se los manda. ¿Cómo lo usa otra persona? {.gancho etiqueta="La pregunta de hoy"}

La semana pasada, `ObservacionTRM` aprendió a explicar con un 422 qué estaba mal. Para usarlo, alguien tiene que abrir Python e importar su módulo.

???
Es el gancho del capítulo, dicho en usted. Pedir respuestas rápidas: «le mando el archivo», «le mando el cuaderno», «lo subo a algún lado». Anotarlas. Añadir la segunda mitad en voz alta: ¿y si le preguntan diez a la vez? El cierre vuelve a ambas.

Transición: lo primero es saber quién está al otro lado de una dirección web.

# Quién atiende {seccion=servidor}

> Cuando abre `/health` en el navegador, ¿quién está al otro lado?

???
Unos 9 minutos.

Transición: son tres piezas.

## El servidor escucha, la aplicación decide y una interfaz las une

::: flujo
1. **Servidor** — Escucha en un puerto y lee la petición HTTP
2. **Aplicación** — Su código: decide qué responder
3. **Servidor** — Convierte la respuesta en HTTP y la devuelve
:::

> Para que cualquier servidor hable con cualquier aplicación, Python tiene una interfaz estándar entre los dos.

???
La petición HTTP es la que vieron en la semana 2: esto es la misma conversación vista desde el otro lado. Servidor y aplicación son cosas distintas; hoy se confunden mucho porque se instalan juntos.

Transición: la interfaz más antigua se ve entera en tres líneas.

## En WSGI, la aplicación es una función que recibe la petición y devuelve bytes {fuente="Eby (2003), Abstract; Eby (2010), The Application/Framework Side"}

```python wsgi_minima.py {resaltar=1-4}
def app(environ, start_response):
    start_response("200 OK",
        [("Content-Type", "text/plain; charset=utf-8")])
    return [b"TRM: 3498.46"]
```

- **`environ`**: un diccionario con el método, la ruta y los encabezados
- **`start_response`**: la función para anunciar el estado y los encabezados
- **Lo que devuelve**: el cuerpo, en bytes

???
Se muestran solo las líneas de la aplicación; el servidor de mentira que la llama está en la sección 2 y su salida es GET / → 200 OK y b'TRM: 3498.46'. WSGI se propuso en la PEP 333, de 2003, y la PEP 3333, de 2010, la actualiza para Python 3. Nadie escribe así un servicio; de eso se encarga un marco.

Transición: una pregunta antes de seguir.

## ¿Con qué estado, tipo de contenido y cuerpo responde esa `app` a `GET /`? {.pregunta tipo=E2}

Diga las tres cosas antes de ver la respuesta.

::: respuesta
Estado **`200 OK`**, `Content-Type` `text/plain; charset=utf-8` y cuerpo **`b'TRM: 3498.46'`**: bytes, no una cadena.
:::

???
Pida al grupo las tres cosas. La salida completa de la sección 2 es: GET / → 200 OK [('Content-Type', 'text/plain; charset=utf-8')] b'TRM: 3498.46'. La app no «sirve» nada: alguien la tiene que llamar.

Transición: WSGI tiene un límite, y de él sale ASGI.

## ASGI es la versión asíncrona de la misma idea, y es la que usa este curso {fuente="ASGI Team (s. f.), introducción y «How does ASGI work?»; Christie (s. f.-b), introducción; Pallets (s. f.-e), introducción; Ramírez (s. f.-b), «Requirements»"}

| Pieza | Con WSGI | Con ASGI (el curso) |
|---|---|---|
| Servidor | gunicorn; `flask run`, solo para desarrollo | uvicorn |
| Marco | Flask, sobre Werkzeug | FastAPI, sobre Starlette y Pydantic |
| Aplicación | `app = Flask(__name__)` | `app = FastAPI()` |

WSGI es síncrona y no admite conexiones largas, como las de WebSocket. La aplicación ASGI es una función `async def` que recibe `scope`, `receive` y `send`.

???
Tabla recortada: Flask también se apoya en Jinja y Click. Starlette es un marco ASGI liviano; FastAPI le agrega la validación con Pydantic y la documentación automática. Qué significa «asíncrona» y por qué importa es la sección 5 de hoy.

Transición: escribamos la aplicación y levantémosla.

# Levantar la aplicación {seccion=arrancar}

> Su archivo corre sin un solo error. Entonces, ¿por qué no responde nadie?

???
Unos 16 minutos. Si hay tiempo y equipo, hacer la demostración en vivo en la terminal.

Transición: empezar por las líneas con que arranca todo servicio.

## `app` es un objeto que el servidor importa; el decorador solo registra la función {columnas=3:2}

```python main.py {resaltar=3,5}
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def raiz():
    return {"servicio": "trm-api", "estado": "vivo"}

@app.get("/health")
async def health():
    return {"status": "ok"}
```

|||

- Se crea **una sola vez**, al importar el módulo
- `@app.get` no atiende nada: **registra** la función en la tabla de rutas
- uvicorn **importa** el módulo y busca esa variable

???
Ese app cumple el mismo papel que la función de WSGI: lo construye el marco y habla ASGI. /health es la que usan los sistemas de monitoreo; vuelve en la semana 12. Las dos funciones son async def porque no esperan nada. Preguntar antes de avanzar: ¿qué pasa si ejecuto python main.py? Importa, crea el objeto, registra las rutas y termina sin salida.

Transición: falta alguien que escuche en un puerto.

## El comando no nombra un archivo: nombra un módulo y una variable {fuente="Christie (s. f.-c), «Application» y --reload; Christie (s. f.-a), introducción"}

```shell Terminal
uvicorn main:app --reload
```

| Fragmento | Qué es |
|---|---|
| `uvicorn` | El servidor ASGI: un programa aparte |
| `main` | El módulo: `main.py` sin la extensión |
| `app` | El nombre de la variable en ese módulo |
| `--reload` | Reinicia al guardar un cambio; es para desarrollo local |

???
Recorrer de izquierda a derecha. Cuando el código vive en un paquete, el punto separa la carpeta del archivo: uvicorn app.main:app es la forma del proyecto integrador. A la izquierda de los dos puntos está dónde; a la derecha, cómo se llama. Que el paquete y la variable se llamen app es una coincidencia frecuente. Demostrar aquí, en una carpeta con solo main.py y el entorno activado.

Transición: ¿cómo sabe que funcionó?

## La terminal queda ocupada, y eso es la señal de que hay servidor {fuente="Capítulo 5, §3: ejecución del 2026-12-08; Christie (s. f.-c), «Socket Binding»; Ramírez (s. f.-c), «Interactive API docs» y «Alternative API docs»"}

```text Salida de uvicorn 0.56.0 {resaltar=1}
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started server process [34768]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
```

- `/health` → `{"status":"ok"}`, el diccionario convertido a JSON
- `/docs` (Swagger UI) y `/redoc` (ReDoc): documentación generada del código
- Desde una **segunda** terminal: `curl http://127.0.0.1:8000/health`

???
Salida recortada: faltan las líneas de vigilancia de la carpeta y del proceso de recarga. 127.0.0.1 es la propia máquina y 8000 el puerto: los valores por defecto de --host y --port. Las dos documentaciones salen del esquema OpenAPI que FastAPI genera del código, por eso no se desactualizan. Con --reload basta guardar; para detener, Ctrl + C.

Transición: la regla que se desprende.

## Si la terminal le devuelve el *prompt*, no hay servidor {.idea icono=fa-terminal}

`python main.py` no da ningún error y no levanta nada.

???
Es la regla para todo el semestre que da el material. Este tropiezo no da ningún mensaje.

Transición: otros fallos sí avisan.

## Cuando no arranca, el mensaje dice dónde mirar {fuente="Capítulo 5, §3: errores provocados con uvicorn 0.56.0 en macOS, 2026-12-08"}

| Lo que dice la terminal | Qué hacer |
|---|---|
| `Could not import module "main".` | Casi siempre, está en otra carpeta: busque `main.py` |
| `Attribute "app" not found in module "main".` | Haga coincidir la variable y el comando |
| `[Errno 48] … address already in use` | Detenga el otro servidor o use `--port 8001` |
| `No module named 'fastapi'` | Casi siempre, el entorno sin activar: actívelo y repita `pip install` |

???
Los tres primeros mensajes vienen abreviados. El 48 es el número de macOS y cambia con el sistema. Los dos primeros se parecen y significan cosas distintas: Could not import module es que ni encontró el archivo; Attribute not found, que lo importó y falta algo adentro.

Transición: un caso para diagnosticar.

## Responde `Attribute "app" not found` y el comando no se puede cambiar. ¿Qué falla? {.pregunta tipo=E3 columnas=1:1}

```python main.py
# Se levanta con:  uvicorn main:app --reload

from fastapi import FastAPI

api = FastAPI()

@api.get("/health")
def health():
    return {"status": "ok"}
```

|||

- Error de sintaxis: al archivo le falta un delimitador o una palabra clave
- Error de importación: FastAPI no está instalado en el entorno activo
- Error de nombre: la aplicación no se llama como el comando lo espera
- Error de ruta: el decorador registra un camino que nadie va a pedir

::: respuesta
**Nombre.** La línea 5 llama `api` a la aplicación; uvicorn busca `app`. Se arregla la variable, no el comando.
:::

???
Es la actividad de diagnóstico de la sección 3 (se quitó una línea en blanco). El comando es el que pide el enunciado del taller. Hay dos arreglos válidos: renombrar la variable o escribir uvicorn main:api; el curso arregla la variable porque la semilla del taller y el Dockerfile de la semana 11 dan por hecho que se llama app.

Transición: con el servidor arriba, el servicio de verdad.

# El primer servicio de trm-api {seccion=servicio}

> El cliente escribe algo mal, o la fuente se cae. ¿Quién tiene la culpa y qué se le responde?

???
Unos 17 minutos. El código es src/app.py en la etiqueta cap-05; se levanta desde la raíz con uvicorn app:app --app-dir src --reload.

Transición: primero, qué ofrece.

## Cuatro rutas: `/health` dice que vive y tres exponen la serie que ya construyó {fuente="Capítulo 5, §4: src/app.py de trm-api, etiqueta cap-05"}

| Ruta | Qué devuelve | Con qué pieza |
|---|---|---|
| `GET /health` | `{"status": "ok"}` | Ninguna |
| `GET /trm?desde&hasta` | Las observaciones vigentes en el rango | `construir_serie` (semana 3) y `ObservacionTRM` (semana 4) |
| `GET /trm/ultima` | La más reciente de los últimos 15 días | La misma serie, desde hoy hacia atrás |
| `GET /trm/rendimientos` | Los rendimientos del rango | `SerieTRM.rendimientos` (semana 3) |

???
Dos decisiones de diseño: la fuente es una variable del módulo, que las pruebas cambian por la muestra congelada (en la semana 8 se hará con Depends); y las tres rutas que consultan la fuente son def, porque la fuente bloquea. /health es async def. La sección 5 de hoy explica por qué.

Transición: así se ve una ruta con parámetros.

## El tipo del parámetro dice qué se acepta, y el tipo de retorno, qué se entrega {fuente="Capítulo 5, §4: src/app.py de trm-api, etiqueta cap-05"}

```python src/app.py (recorte) {resaltar=2}
@app.get("/trm")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    return list(serie_o_502(rango.desde, rango.hasta))

@app.get("/trm/rendimientos")
def trm_rendimientos(
    rango: Annotated[RangoFechas, Query()], log: bool = False
) -> list[float]:
    serie = serie_o_502(rango.desde, rango.hasta)
    if len(serie) < 2:
        raise HTTPException(status_code=422, detail=
            f"se necesitan al menos 2 observaciones; el rango tiene {len(serie)}")
    return serie.rendimientos(logaritmicos=log)
```

???
Recortado: se quitaron las docstrings y se partieron la firma de rendimientos y el raise. Los parámetros de consulta son lo que va después del ?. log es un parámetro suelto con valor por defecto: si no llega, vale False. El if de las dos observaciones se discute en una pregunta más adelante.

Transición: ¿qué es RangoFechas?

## Un modelo agrupa `desde` y `hasta` y revisa la regla entre los dos {columnas=3:2 fuente="Ramírez (s. f.-d), «Query Parameters with a Pydantic Model»; Ramírez (s. f.-e), «Alternative (old)»"}

```python src/modelos.py {resaltar=7-10}
class RangoFechas(BaseModel):
    desde: date
    hasta: date

    @model_validator(mode="after")
    def en_orden(self) -> "RangoFechas":
        if self.desde > self.hasta:
            raise ValueError(
                f"rango invertido: {self.desde} > {self.hasta}")
        return self
```

|||

- Se **reutiliza** en varias rutas, con sus validaciones
- La misma regla de la vigencia de la semana 4
- `Annotated` es la forma recomendada para código nuevo

???
Se quitó la docstring. La forma Query(...) como valor por defecto se ve en código anterior a FastAPI 0.95.0; la documentación la llama alternativa vieja.

Transición: sigamos una petición por todo el camino.

## Lo que entra como texto sale como datos validados {fuente="Capítulo 5, §4: figura 1, con src/app.py de trm-api en cap-05"}

::: flujo {.paso}
1. **uvicorn** — Lee la petición HTTP y llama a app
2. **app** — Busca la ruta /trm registrada
3. **RangoFechas** — Convierte en date y revisa el orden; si falla, 422
4. **fuente.pedir** — La muestra o datos.gov.co; si no responde, 502
5. **SerieTRM** — Cada fila, una ObservacionTRM validada
6. **JSON** — La lista, con las fechas como texto
:::

???
Es la figura 1; el componente interactivo CaminoPeticion la recorre en el material. Antes de avanzar cada paso, preguntar qué tiene en la mano: en la URL todo es texto; lo que cambia el tipo es la validación. Con la muestra de noviembre, del 10 al 14 salen cuatro observaciones: la del 11 rige también el 12, y la del sábado 14 rige hasta el 17.

Transición: ¿y cuando el cliente se equivoca?

## El cliente que se equivoca recibe un 422 que dice dónde y por qué {fuente="Capítulo 5, §4: demo_422.py; Fielding et al. (2022), §15.5.21"}

| La petición | `type` | `loc` |
|---|---|---|
| `desde=14/11/2026` | `date_from_datetime_parsing` | `['query', 'desde']` |
| Falta `hasta` | `missing` | `['query', 'hasta']` |
| `desde` posterior a `hasta` | `value_error` | `['query']` |

> `loc` empieza con `"query"`, no con `"body"`: el error está en los parámetros de consulta.

???
Tabla resumida de la salida de demo_422.py. El rango invertido tiene loc query a secas porque la regla es de todo el modelo, no de un campo. Los tres los escribe FastAPI solo, con el formato de la semana 4. El cuarto caso de la demo lo escribe trm-api a mano: es la pregunta que sigue.

Transición: un rango que es válido y aun así no sirve.

## Sin el `if len(serie) < 2`, con una sola observación daría `[]` con 200. ¿Por qué 422? {.pregunta tipo=E8}

- Porque FastAPI no puede convertir una lista vacía a JSON
- Porque el 200 solo se usa cuando la lista trae dos o más datos
- Porque así el cliente puede volver a intentar la misma petición
- Porque una lista vacía se confunde con una serie sin datos

::: respuesta
**Porque se confunde con una serie sin datos.** Con 200 y `[]`, quien llama no distingue «no hubo cotizaciones» de «el rango no alcanza para calcular».
:::

???
El detail es un texto y no una lista: «se necesitan al menos 2 observaciones; el rango tiene 1», porque lo escribe trm-api con HTTPException. Es una decisión de diseño: va al contrato.

Transición: ¿y si el que falla no es el cliente?

## Cuando falla la fuente, la culpa no es del cliente: 502 {fuente="Fielding et al. (2022), §15.6.3 y §15.5.5; capítulo 5, §4: demo_502.py"}

```python src/app.py
def serie_o_502(desde: date, hasta: date) -> SerieTRM:
    try:
        return construir_serie(fuente, desde, hasta)
    except requests.RequestException as e:
        raise HTTPException(status_code=502,
            detail=f"la fuente de la TRM no respondió: {type(e).__name__}")
    except pydantic.ValidationError as e:
        raise HTTPException(status_code=502, detail=
            f"la fuente de la TRM mandó {e.error_count()} dato(s) inválido(s)")
```

Y si la fuente responde pero no hay observaciones en 15 días, `/trm/ultima` da **404**.

???
Se quitó la docstring y se partieron las dos líneas de HTTPException. 502 es el código de un intermediario que recibió una respuesta inválida del servidor que consultó; el RFC define el 504 para cuando no responde a tiempo, y trm-api usa 502 para cualquier fallo de la fuente. Un 422 confundiría. Aviso para la semana 6: en /openapi.json aparecen el 200 y el 422, pero no el 502 ni el 404, porque se lanzan con HTTPException.

Transición: ¿qué trabajo de estos hace el marco por usted?

# Flask frente a FastAPI {seccion=flask}

> La misma ruta, escrita en los dos. ¿Quién revisa las fechas?

???
Unos 9 minutos. Flask existe desde 2010 y se ve en mucho código. No es parte de trm-api ni hace falta instalarlo.

Transición: la ruta en Flask.

## En Flask, los parámetros llegan como texto y la conversión la pide usted {fuente="Pallets (s. f.-b), TypeConversionDict.get; capítulo 5, §5: flask_trm.py con Flask 3.1.3"}

```python flask_trm.py {resaltar=3-6}
@app.route("/trm")
def trm():
    desde = request.args.get("desde", type=date.fromisoformat)
    hasta = request.args.get("hasta", type=date.fromisoformat)
    if desde is None or hasta is None:
        return jsonify({"error": "faltan desde o hasta"}), 400
    return jsonify({"desde": desde.isoformat(), "hasta": hasta.isoformat()})
```

Si la función de conversión lanza `ValueError`, `get` devuelve el valor por defecto, como si el parámetro no hubiera llegado.

???
Se quitaron las importaciones, la creación de app y el ciclo de prueba. Dar un minuto para leerlo, porque sigue la predicción.

Transición: que predigan.

## ¿Qué responde Flask a `/trm?desde=14/11/2026&hasta=2026-11-20`? {.pregunta tipo=E2}

- 400 con «faltan desde o hasta», aunque desde sí llegó
- 200 con desde en None, porque la ruta no revisa nada
- 422 con un error date_from_datetime_parsing en desde
- 500 porque date.fromisoformat lanza un ValueError sin capturar

::: respuesta
**400 con «faltan desde o hasta».** El `ValueError` se traga, `desde` queda en `None` y el motivo real se pierde.
:::

???
Pedir que voten. Es el fallo silencioso de la semana 2: el error existe, pero no llega a quien lo puede arreglar. FastAPI responde 422 con date_from_datetime_parsing y loc en desde.

Transición: y hay un segundo problema.

## Flask deja pasar el rango invertido; FastAPI lo revisa en un solo lugar {columnas=1:1 fuente="Capítulo 5, §5: salida de flask_trm.py; Pallets (s. f.-d), «Performance»"}

### En Flask
- El motivo se pierde
- `desde=2026-11-14&hasta=2026-11-10` → **200**
- Se puede validar, pero a mano
- Acepta `async def`, pero sigue siendo WSGI: cada petición ocupa un worker

|||

### En FastAPI
- 422 con `type` y `loc`
- El rango invertido lo rechaza `RangoFechas`, en todas las rutas que lo usan
- El tipo queda publicado en el esquema

???
Nada de esto es imposible en Flask: la diferencia es el punto de partida. Flask acepta async def desde la versión 2.0, con el extra flask[async], pero el número de peticiones que puede atender a la vez no cambia. La sección que sigue mide qué significa eso.

Transición: la conclusión de la comparación.

## En FastAPI, el tipo del parámetro es la validación {.idea icono=fa-shield-halved}

Y además queda publicado en el contrato de la API.

???
Es la frase con que el material resume la diferencia. Recordar que viene del mismo Pydantic de la semana 4.

Transición: hasta aquí hemos atendido de a una petición. ¿Qué pasa con diez?

# Síncrono y asíncrono {seccion=asincronia}

> Mientras el servidor espera a datos.gov.co, ¿qué pasa con las demás peticiones?

???
Unos 24 minutos: la sección más larga. Las cifras vienen de esperas simuladas.

Transición: dos palabras que se confunden.

## Concurrencia es intercalar esperas; paralelismo es hacer varias cosas a la vez {fuente="Ramírez (s. f.-a), «Is concurrency better than parallelism?»"}

::: tarjetas {columnas=2}
### Concurrencia
Avanzar en varias tareas **intercalándolas**, aprovechando las esperas.
### Paralelismo
Hacer varias cosas **literalmente al mismo tiempo**, en varios procesadores.
:::

> La concurrencia sirve sobre todo cuando hay mucho que esperar, y un servicio pasa la mayor parte del tiempo esperando.

???
Ejemplos del material: la respuesta de datos.gov.co, un archivo, una base de datos.

Transición: una ruta que espera dos cosas, escrita de dos formas.

## Con `gather`, las dos esperas corren a la vez: 0,3 s en lugar de 0,5 s {fuente="Python Software Foundation (s. f.-a), asyncio.gather; capítulo 5, §6"}

```python evaluar_flask.py
@app.route("/resumen")
def resumen():
    trm = pedir_trm()            # 0,3 s ...
    tasa = pedir_tasa_interes()  # ... y después 0,2 s: 0,5 s en total
    return jsonify({"trm": trm, "tasa": tasa})
```

```python evaluar_fastapi.py
@app.get("/resumen")
async def resumen():
    trm, tasa = await asyncio.gather(
      pedir_trm(), pedir_tasa_interes())  # las dos esperas a la vez: 0,3 s
    return {"trm": trm, "tasa": tasa}
```

???
Se partió la línea de gather. pedir_trm tarda 0,3 s y pedir_tasa_interes 0,2 s, con time.sleep en Flask y asyncio.sleep en FastAPI. Una petición tarda 0,5 s en Flask y 0,3 s en FastAPI. Antes de la figura, preguntar: con diez peticiones a la vez y un gunicorn de un worker, ¿cuándo termina la última?

Transición: se midió con diez peticiones simultáneas y cuatro formas de servir la ruta.

## Atender de una en una multiplica la espera por el número de peticiones {.plena fuente="Capítulo 5, figura 2: cronograma.py, 2026-12-08, una corrida, Python 3.14.4, Apple M4 Pro"}

![Cada barra va de cuando sale una petición a cuando llega su respuesta](recursos/m5/cronograma.json){alto=440}

???
Revelar configuración por configuración, pidiendo predicción antes de cada una. Un worker de gunicorn atiende una petición a la vez: la décima termina a los 5 s. Con cuatro workers, tandas. flask run trae los hilos encendidos y atiende las diez a la vez, pero es el servidor de desarrollo y no se debe usar en producción. uvicorn, con un proceso, también: mientras una espera, el bucle de eventos atiende a las demás. Son cifras de una corrida con esperas simuladas; lo que se sostiene es el orden de magnitud. Fuentes: Chesneau (s. f.), «Worker Types»; Pallets (s. f.-c).

Transición: una para pensar la figura.

## Con cuatro workers de gunicorn, ¿por qué la última termina en 1,5 s y no en 0,5 s? {.pregunta tipo=E7}

- Porque los cuatro workers comparten un solo hilo y se turnan
- Porque gunicorn reserva un worker para revisar la salud
- Porque cada worker atiende de a una: diez son tres tandas
- Porque cada worker tarda un segundo extra en arrancar

::: respuesta
**Cada worker atiende de a una:** tandas de 4, 4 y 2, de 0,5 s cada una. Más workers acortan la fila, pero cada uno sigue esperando de a una.
:::

???
Es la pregunta E7 de la sección 6.

Transición: uvicorn aguantó las diez, pero hay una forma de arruinarlo.

## Una espera sin `await` dentro de `async def` detiene todas las peticiones {fuente="Ramírez (s. f.-a), «Path operation functions»"}

```python rutas_bloqueo.py
@app.get("/espera/async"
)  # MAL: una espera que bloquea dentro de async def
async def espera_async():
    time.sleep(0.3)  # como requests.get(...) o open(...).read()
    return {"ok": True}

@app.get("/espera/def"
)  # BIEN: la misma espera en def; FastAPI la corre en un hilo
def espera_def():
    time.sleep(0.3)
    return {"ok": True}
```

El bucle de eventos solo cambia de tarea en un `await`; con `def`, FastAPI usa otro hilo.

???
Se partieron las dos líneas del decorador. requests.get, open(...).read() y time.sleep bloquean. Pedir una cifra: diez peticiones a la vez a cada ruta, ¿cuánto tarda la última?

Transición: la cifra.

## Con diez peticiones a la vez, la última esperó a las nueve anteriores {.dato cifra="3,04 s" fuente="Capítulo 5, §6: bloqueo.py, 2026-12-08, Apple M4 Pro; la menor de tres ráfagas"}

Con `async def` y `time.sleep(0.3)`. La misma espera en `def`: **0,31 s**.

???
Con el cálculo trivial (200 peticiones) casi no hay diferencia: 0,57 s con async def y 0,58 s con def. Para ese caso, FastAPI recomienda async def.

Transición: ahora diagnostique una.

## Desde que entró esta ruta, hasta `/health` va lento. ¿Qué pasa? {.pregunta tipo=E3 .denso}

```python
URL = "https://www.datos.gov.co/resource/32sa-8pi3.json"

@app.get("/trm/hoy")
async def trm_hoy():
    filas = requests.get(URL, timeout=10).json()
    return filas[0]
```

- Error de concurrencia: una espera bloqueante dentro de async def detiene el bucle
- Error de sintaxis: dentro de async def, requests.get solo se puede llamar con await
- Error de red: a la petición le falta un encabezado que datos.gov.co exige
- Error de tipo: la ruta devuelve un diccionario y FastAPI espera un modelo

::: respuesta
**Concurrencia.** Sin cambiar de librería: `def` en la firma de `trm_hoy`. La otra salida: `httpx.AsyncClient` con `await`.
:::

???
Actividad de la sección 6; se quitaron las importaciones y la creación de app. Python no protesta porque llamar a una función normal dentro de async def es válido: el error solo se ve con carga. Lo que no funciona es mezclar async def con una librería que bloquea.

Transición: hay cosas que no esperan nada y aun así detienen el bucle.

## En `async def`, un cálculo pesado también detiene el bucle: mándelo a otro proceso {fuente="Capítulo 5, §6: pool.py, 2026-12-08, una corrida, Apple M4 Pro; Python Software Foundation (s. f.-b)"}

| Dónde corre el bootstrap | Cuánto tarda | `/health`, pedida 0,1 s después |
|---|---|---|
| En el bucle (`async def`) | 1,49 s | 1,39 s |
| En un hilo (`def`) | 1,49 s | 0,11 s |
| En otro proceso (`run_in_executor`) | 1,47 s | 0,00 s |

El bootstrap: **dos millones de réplicas**, puro cálculo, sin esperas.

???
El bootstrap tiene dos millones de réplicas. Con def, el hilo del cálculo y el de la ruta compitieron por el mismo proceso. El grupo de procesos se crea en el lifespan, cuando arranca la aplicación, y se cierra cuando se detiene; el código está en rutas_pool.py. 0,00 s es la cifra redondeada a dos decimales.

Transición: todo lo anterior cabe en una regla de cuatro casos.

## La forma de declarar la ruta depende de lo que espera {fuente="Ramírez (s. f.-a), «In a hurry?»; Python Software Foundation (s. f.-b)"}

| Lo que hace la ruta | Cómo se declara | Ejemplo |
|---|---|---|
| Espera con una librería que se usa con `await` | `async def` con `await` | `httpx.AsyncClient` |
| Espera con una librería que bloquea | `def` | `requests`, `open` |
| No espera y el cálculo es trivial | `async def` | `/health` |
| No espera, pero el cálculo es pesado | `async def` y un grupo de procesos | Un bootstrap |

???
Es la tabla de la sección 6. El material trae además un emparejamiento para practicarla.

Transición: ¿y si no sabe en cuál está?

## Si no sabe en cuál caso está, use `def` {.idea icono=fa-scale-balanced fuente="Ramírez (s. f.-a), «In a hurry?»"}

Equivocarse por ese lado cuesta un hilo; por el otro, el servicio entero.

???
Recoge la documentación de FastAPI. Cerrar la sección dejando claro que async por sí solo no acorta una espera; permite atender a otros mientras tanto.

Transición: el servicio ya atiende bien en su portátil. ¿Qué cambia afuera?

# Del portátil a producción {seccion=produccion}

> El mismo servidor y la misma aplicación: ¿qué cambia cuando quien pide no es usted?

???
Unos 5 minutos. Es material de consulta: el despliegue es tema de las semanas 11 y 12.

Transición: comparar las dos filas.

## Cambian el comando y quién llega; la aplicación es la misma {fuente="Capítulo 5, figura 3; Christie (s. f.-a), «Running from the command line»; Christie (s. f.-c), «Socket Binding»"}

![Figura 3 del material](recursos/m5/portatil-produccion.svg){alto=300}

- **Sin `--reload`**: en producción el código no cambia mientras corre
- **`--host 0.0.0.0`**: disponible en la red; dentro de un contenedor es indispensable

???
El comando sale del CMD del Dockerfile de trm-api (capítulo 11); el definitivo agrega las migraciones de la base y lee el puerto de una variable de entorno. --workers es opcional y no se combina con --reload: uvicorn 0.56.0 avisa y sigue con un proceso. Muchos tutoriales usan gunicorn con uvicorn.workers, que está obsoleto; este curso no usa gunicorn para desplegar.

Transición: comprobar que se entendió.

## ¿Por qué el `CMD` del Dockerfile lleva `--host 0.0.0.0`? {.pregunta etiqueta="Pregunta para la clase"}

- Para que uvicorn use todos los procesadores
- Para que el reinicio automático funcione
- Para cifrar las conexiones con HTTPS
- Para atender desde fuera de la máquina

::: respuesta
**Para atender desde fuera de la máquina.** Sin `--host`, uvicorn escucha en `127.0.0.1`, y en un contenedor las peticiones llegan de fuera.
:::

???
Es de «Comprueba lo que entendiste» (síntesis).

Transición: ahora le toca a su proyecto.

# El reto de la semana {seccion=practica}

> Antes de escribir rutas, ¿qué promete su API?

???
Unos 6 minutos, y la práctica en la sesión.

Transición: primero el contrato.

## El reto: escribir primero el contrato y después el primer servicio de su proyecto

::: flujo
1. **Contrato** — En el README: al menos tres rutas, incluida /health
2. **src/app.py** — Al menos una ruta con modelo y regla entre dos campos; otra con algo de sus semanas 1 a 3
3. **Fallas** — Si cae la fuente o no hay datos: decidirlo y escribirlo en el contrato
4. **tests/test_app.py** — Con TestClient, y commits con sentido
:::

**Entrega:** el enlace al repositorio. Sin Wi-Fi, `python -m pytest` pasa entero.

???
El contrato dice qué recibe, qué devuelve y con qué códigos; el de trm-api en la sección 8 es el ejemplo de formato. Está bien si hay al menos una prueba por cada código de error del contrato, las de 422 comprueban type y loc, cada ruta es def o async def según la regla y /docs muestra los parámetros. Fijar en requirements.txt fastapi, uvicorn y httpx2: con httpx a secas, importar TestClient da un aviso de obsolescencia en Starlette 1.10.0. trm-api fija httpx2==2.18.1. Si se atasca, compare con la etiqueta cap-05, sobre todo tests/test_app.py, y escriba su versión.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- Otra persona lo usa por un **servidor** que escucha y llama a su `app`: uvicorn y FastAPI
- Los tipos **validan** y van al esquema; el 502 y el 404 todavía no
- Cada falla tiene su código: 422 el cliente, 502 la fuente, 404 sin datos
- **`def`** si bloquea; **`async def`** con `await` o cálculo trivial; cálculo pesado, a otro proceso; en duda, `def`
- En producción: el mismo servidor, sin `--reload` y con `--host 0.0.0.0`

???
Volver a las respuestas del principio: mandar el archivo o el cuaderno obliga a que la otra persona abra Python; un servicio responde desde un navegador, desde curl o desde otro programa. Y a la segunda mitad: diez a la vez se atienden si la ruta no detiene el bucle. Puente a la semana 6: routers, códigos declarados en /docs y la documentación que FastAPI genera. Tarea: el reto y el contrato.
