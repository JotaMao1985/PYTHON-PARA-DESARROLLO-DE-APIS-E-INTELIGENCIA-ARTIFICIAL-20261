---
modulo: ../../2_Python_para_APIS_IA_HTTP.html
agenda: si
duracion: 90
lema: Un dato que no sabe viajar no sale de su máquina.
---

<!--
  Semana 2 · Serialización y el protocolo HTTP. Hecha el 2026-12-21 sobre el capítulo reescrito
  (trm-api en la etiqueta cap-02). 90 minutos de exposición, decisión del docente; el resto de
  la sesión es la práctica guiada de la sección 7.

  El arco:
  · La pregunta: la primera respuesta real de la API trae el número como texto, "3182.99". ¿Cómo
    lo convierte en un dato en el que pueda confiar, sin perder ni inventar nada?
  · Lo que hace falta: pedir y leer el mensaje (§2), saber qué se pide y qué contestan (§3),
    convertir y rechazar a mano (§4), guardar y enviar el registro (§5), probarlo sin red y
    llevarlo al proyecto (§6 y §7).
  · La respuesta, en el cierre: se pide con límite de espera, no se esconde el error, se convierte
    validando, el hueco no se rellena con cero y se guarda en JSON.

  Quedan en el material: el comando curl completo (§2), el emparejamiento petición-código (§3),
  el conteo de filas con $select (§4, solo su pregunta), el repaso de funciones (§8), las
  preguntas de comprobación y los enlaces de la síntesis (§9).
-->

## El precio llega como texto. ¿Cómo lo convierte en un dato en el que pueda confiar? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 2, §1 y §2: trm-api y los datos de la Superintendencia Financiera"}

La API responde bien, y su clasificador dice «precio no válido» ante `"valor": "3182.99"`.

???
El caso de la semana: la Tasa Representativa del Mercado peso-dólar que publica la Superintendencia Financiera en datos.gov.co, con licencia CC BY-SA 4.0. Es el repositorio `trm-api`, que hoy hace su primera petición. Pedir respuestas rápidas, «lo convierto con float», y anotarlas: el cierre vuelve a ellas, porque float es apenas una parte.

Transición: veamos primero cómo falla el clasificador de la semana 1.

# La primera petición {seccion=peticion}

> ¿Qué envía su programa y qué le llega de vuelta?

???
Unos 16 minutos.

Transición: con el clasificador de la semana 1 y la primera fila real.

## El registro trae un precio positivo. ¿Qué responde el clasificador de la semana 1? {.pregunta tipo=E2}

```python supuesto.py {resaltar=3-4,9-10}
def clasificar_registro(registro: object) -> str:
    match registro:
        case {"ticker": str(ticker),
              "precio": int() | float() as precio} if precio > 0:
            return f"válido: {ticker} a {precio}"
        case {"ticker": str(), "precio": _}:
            return "precio no válido"
        …
fila = {"valor": "3182.99", …}
print(clasificar_registro({"ticker": "USDCOP", "precio": fila["valor"]}))
```

::: respuesta
**«precio no válido».** `int() | float()` no encaja con una cadena. Con `float(...)` antes, sería «válido: USDCOP a 3182.99».
:::

???
Recortado: faltan la docstring, los dos últimos casos y el resto de campos de la fila. Pedir que escriban la salida antes de revelar.

Transición: ¿por qué un precio llega entre comillas?

## El valor llega como texto por decisión de la plataforma, no por descuido {fuente="Tyler Technologies (s. f.-c), «Number Datatype»"}

- Sus números pueden ser más grandes o más precisos de lo que admite un lector de JSON
- Por eso varios de sus formatos, JSON entre ellos, los envían como cadena
- Convertir ese texto en número **es trabajo suyo**

???
Insistir en que no es un error que se vaya a corregir: está documentado. Esa conversión es la sección de validación, más adelante.

Transición: ahora sí, la petición completa.

## Con requests, un diccionario de parámetros arma la URL {fuente="Capítulo 2, §2: ejecutado el 2026-12-03"}

```python primera_peticion.py {resaltar=7}
URL = "https://www.datos.gov.co/resource/32sa-8pi3.json"
params = {
    "$where":
        "vigenciahasta >= '2026-11-01' AND vigenciadesde <= '2026-11-30'",
    "$order": "vigenciadesde",
}
respuesta = requests.get(URL, params=params, timeout=10)
print(respuesta.status_code)
filas = respuesta.json()
print(type(filas).__name__, len(filas))
print(type(filas[0]["valor"]).__name__)
#> 200
#> list 17
#> str
```

???
Recortado: falta el `import requests`; el archivo completo imprime además el Content-Type, la URL armada y la primera fila. Hacerlo en vivo si hay red y mostrar `respuesta.url`: se ven escapados los espacios, las comillas y el signo pesos.

Transición: cuatro detalles de este bloque vuelven en todo el curso.

## Cuatro detalles de esta petición vuelven en todo el curso {fuente="Kenneth Reitz and contributors (s. f.); Tyler Technologies (s. f.-d) y (s. f.-e)"}

::: tarjetas {columnas=2}
### `params`
requests convierte el diccionario en la cadena de consulta que va después del `?`
### `$where` y `$order`
Filtran y ordenan. Sin `$limit`, llegan como máximo 1000 filas: las series largas se paginan
### `timeout=10`
No es opcional: sin él, el programa puede esperar sin fin a un servidor que no responde
### `.json()`
Convierte el contenido en objetos de Python; los valores siguen siendo texto
:::

???
`$where`, `$order` y `$limit` son parámetros de consulta de esta API, no de HTTP. `timeout` y `.json()` son de requests.

Transición: nada de esto es propio de requests.

## Sin Python es igual: una petición HTTP es texto que viaja {fuente="Capítulo 2, §2: curl -v, salida real recortada, 2026-12-03"}

```text curl -v (lo que se envía y lo que llega)
> GET /resource/32sa-8pi3.json?… HTTP/1.1
> Host: www.datos.gov.co
> User-Agent: curl/8.7.1
> Accept: application/json
>
< HTTP/1.1 200 OK
< Content-Type: application/json;charset=utf-8
< X-SODA2-Types: ["number","text","floating_timestamp",…]
< Last-Modified: Wed, 02 Dec 2026 23:05:46 GMT
<
[{"valor":"3235.59","unidad":"COP",…}]
```

???
Las líneas con «>» son la petición y las de «<», la respuesta. Se acortaron la ruta, el encabezado de tipos y el contenido, y se quitó X-SODA2-Fields. El comando está en la sección 2; aquí se pidió solo el 4 de noviembre.

Transición: las dos partes tienen la misma forma.

## Petición y respuesta tienen la misma forma: primera línea, encabezados y contenido {fuente="Capítulo 2, figura 1: petición capturada con curl -v el 2026-12-03"}

![Una petición real a la TRM y su respuesta](recursos/m2/la-primera-peticion-1.svg){alto=420}

???
Recorrer los números: línea de petición o de estado, encabezados «nombre: valor», y después de una línea vacía, el contenido. Detenerse en la contradicción: X-SODA2-Types declara valor como número y el contenido lo trae entre comillas. La figura interactiva «FiguraAnatomia» está en el material.

Transición: ya sabemos leer la respuesta. ¿Cuántas filas trae un mes?

## Noviembre devuelve 17 filas porque cada fila es un intervalo, no un día {fuente="Capítulo 2, §2: ejecutado el 2026-12-03"}

- La fila del sábado 31 de octubre vale hasta el martes 3 de noviembre
- El filtro pide las filas cuya vigencia **toca** noviembre:

```text
vigenciahasta >= '2026-11-01' AND vigenciadesde <= '2026-11-30'
```


???
Dibujar en el tablero una línea de tiempo con el intervalo del 31 al 3. No decir todavía cuántas filas devuelve el otro filtro: lo van a predecir.

Transición: que lo predigan.

## Si se filtra solo por `vigenciadesde` en noviembre, ¿cuántas filas llegan? {.pregunta tipo=E2 fuente="Capítulo 2, §2"}

```text
vigenciadesde >= '2026-11-01' AND vigenciadesde <= '2026-11-30'
```

- 17, las mismas: el filtro dice lo mismo con otras palabras
- 16: se pierde la fila que empezó el 31 de octubre
- 30, una por cada día de noviembre
- Un error 400, porque AND no se puede usar dos veces

::: respuesta
**16: se pierde la fila que empezó el 31 de octubre.** Tiene `vigenciadesde` 2026-10-31, fuera del filtro nuevo, aunque rigió del 1 al 3 de noviembre. Comprobado contra la API.
:::

???
Es la pregunta E2 de la sección 2. Pedir voto a mano alzada antes de revelar. Después de revelar: filtrar solo por `vigenciadesde` deja sin la TRM que rigió del 1 al 3.

Transición: hasta aquí todo salió con un 200. ¿Y cuando no?

# Métodos y códigos de estado {seccion=protocolo}

> ¿Qué le está pidiendo al servidor, y qué le está contestando él?

???
Unos 17 minutos.

Transición: primero, los verbos.

## El método dice qué quiere hacer, y dos propiedades importan más que su nombre {fuente="Fielding et al. (2022), §9.2 y §9.3"}

| Método | Para qué | ¿Seguro? | ¿Idempotente? |
|---|---|---|---|
| `GET` | Pedir una representación del recurso | Sí | Sí |
| `HEAD` | Como GET, pero solo los encabezados | Sí | Sí |
| `POST` | Enviar datos para que el recurso los procese | No | No |
| `PUT` | Crear o reemplazar el recurso con lo que envía | No | Sí |
| `DELETE` | Eliminar el recurso | No | Sí |

???
Seguro: la semántica es de solo lectura; también lo son OPTIONS y TRACE. Idempotente: repetir la petición tiene el mismo efecto que hacerla una vez. Preguntar qué pasa si se envía dos veces el mismo POST y dos veces el mismo PUT.

Transición: «seguro» se presta a una confusión.

## Que GET sea «seguro» quiere decir solo lectura, no confidencial {.idea icono=fa-lock fuente="Fielding et al. (2022), §9.2.1, §9.3.1 y §17.9"}

Lo que protege los datos en el camino es HTTPS. Una URL se comparte, se guarda y queda en los registros de los servidores: no meta en ella nada sensible.

???
Además, un GET no debería llevar contenido: no tiene semántica definida y algunos servidores rechazan la petición.

Transición: eso es lo que usted envía. Ahora, lo que le contestan.

## La primera cifra del código de estado dice la clase de respuesta {fuente="Fielding et al. (2022), §15"}

| Clase | Significado | En este curso |
|---|---|---|
| 1xx | Informativa: se recibió y sigue el proceso | No los va a ver |
| 2xx | Éxito: se recibió, se entendió y se aceptó | `200` de la primera petición |
| 3xx | Redirección: falta otra acción | requests las sigue por usted |
| 4xx | Error del cliente: la petición está mal o no se puede atender | `400`, `403`, `404`, `422`, `429` |
| 5xx | Error del servidor ante una petición en apariencia válida | No dependen de usted; reintentar más tarde |

???
El 422 se ve en la semana 6. La distinción práctica: con un 4xx hay que corregir la petición; con un 5xx, esperar y reintentar.

Transición: los errores no se estudian en abstracto; se provocan.

## Cuatro peticiones mal hechas a propósito: ¿qué código devuelve cada una? {.pregunta tipo=E2 fuente="Capítulo 2, §3: ejecutado el 2026-12-03"}

```python errores.py
pruebas = [
    ("columna que no existe", "GET", URL, {"$where": "precio > 0"}),
    ("$limit que no es número", "GET", URL, {"$limit": "diez"}),
    ("conjunto que no existe", "GET",
     "https://www.datos.gov.co/resource/xxxx-xxxx.json", {}),
    ("POST al conjunto", "POST", URL, {}),
]
```

::: respuesta
**400, 400, 404 y 403.** Petición mal formada (columna y `$limit`), recurso no encontrado, y entendida pero rechazada: el conjunto se lee, no se escribe.
:::

???
Ejecutado el 2026-12-03, según el material. Si hay red, correrlo en vivo después de que anoten los cuatro números. Sobre el 403: aquí el material lo lee como «se puede leer, no escribir»; el ejercicio E8, más adelante, muestra que el mensaje era «authentication_required». En pantalla solo está la lista; el archivo recorre las pruebas con `requests.request(metodo, url, params=params, timeout=10)` e imprime el código de cada una.

Transición: faltan tres códigos que conviene reconocer.

## Hay tres códigos más que conviene reconocer antes de encontrarlos {fuente="Fielding et al. (2022), §15.5; Nottingham y Fielding (2012), §4; Tyler Technologies (s. f.-b)"}

- `422 Unprocessable Content`: la sintaxis está bien, pero el servidor no puede procesar lo que pide. FastAPI lo devuelve cuando un dato no pasa la validación
- `429 Too Many Requests`: demasiadas peticiones en un tiempo dado. Sin token, esta API reparte un cupo entre quienes comparten dirección IP
- `413 Content Too Large`: un servidor puede rechazar un cuerpo demasiado grande; POST sí tiene límite

???
El cupo sin token es por dirección IP y compartido: conviene advertirlo antes de que alguien haga un ciclo de peticiones en clase.

Transición: algunas API piden saber quién pregunta.

## Las credenciales no van en la URL, y cada forma tiene sus condiciones

::: tarjetas {columnas=3}
### Basic
Usuario y contraseña en un encabezado. La contraseña viaja en claro: nunca sin HTTPS
### Clave propia
Como `X-App-Token` de esta API: sirve sobre todo para atribuir peticiones y subir el cupo
### Bearer token
El de OAuth 2.0. Va en un encabezado o en el cuerpo, no en la URL
:::

<small>Fuente: Reschke (2015), §4; Tyler Technologies (s. f.-b); Jones y Hardt (2012), §5.3</small>

???
El prefijo «X-» es una costumbre vieja que la recomendación actual pide no usar en parámetros nuevos (Saint-Andre y otros, 2012, §3). Las claves de verdad llegan en la semana 8, con `.env`. La versión más nueva de esta API ya exige token o usuario; el curso usa `/resource/`, que hoy responde sin él.

Transición: con credenciales, el código correcto no siempre es el que devuelve el servidor.

## Un POST sin credenciales recibió un 403. Según RFC 9110, ¿qué código lo describe mejor? {.pregunta tipo=E8 fuente="Fielding et al. (2022), §15.5.2 y §15.5.4"}

El mensaje de la respuesta era «authentication_required».

- 403: el servidor entendió la petición y se niega a cumplirla
- 404: el recurso no existe para usted
- 401, con un encabezado WWW-Authenticate
- 400: la petición está mal formada

::: respuesta
**401, con un encabezado WWW-Authenticate.** El 401 dice que faltan credenciales válidas y trae el desafío; el 403, que entendió y se niega, también por otras razones. Leer un código es saber qué hacer después.
:::

???
Es la pregunta E8 de la sección 3. Cerrar la sección: el código le dice si debe corregir la petición, identificarse, esperar o no insistir.

Transición: ya sabemos pedir y leer. Falta convertir el texto en datos.

# Del texto a los tipos {seccion=validacion}

> Si la petición falla o falta un dato, ¿qué debe quedar en su tabla?

???
Unos 17 minutos. Es la sección que más pesa en el proyecto. Este es el archivo `src/fuente.py` de `trm-api` en la etiqueta `cap-02`.

Transición: la función que habla con la API.

## `pedir_trm` no esconde los errores: los deja subir {fuente="Kenneth Reitz and contributors (s. f.), «Errors and Exceptions»"}

```python src/fuente.py {resaltar=9}
def pedir_trm(desde: date, hasta: date,
              timeout: float = 10.0) -> list[dict]:
    params = {
        "$where": …,
        "$order": "vigenciadesde",
    }
    respuesta = requests.get(URL_TRM, params=params,
        headers={"Accept": "application/json"}, timeout=timeout)
    respuesta.raise_for_status()
    return respuesta.json()
```

Una lista vacía diría «no hubo TRM», que es falso; un error dice «no pude preguntar».

???
Se quitaron la docstring y el comentario, y el `$where` se abrevió con «…»: es el mismo filtro de vigencia, armado con las fechas `desde` y `hasta`. `raise_for_status()` lanza una excepción con 4xx o 5xx.

Transición: ¿qué pasa cuando alguien «protege» esa llamada?

## La API respondió 503 y el informe mostró la TRM en cero. ¿Cuál es el fallo? {.pregunta tipo=E3 columnas=1:1}

```python
def trm_del_dia(dia: date) -> float:
    try:
        filas = pedir_trm(dia, dia)
        return float(filas[0]["valor"])
    except Exception:
        return 0.0
```

|||

- Error de sintaxis: falta un except con nombre
- Error de lógica: un fallo se disfraza de dato
- Error de tipo: float no acepta texto
- Error de red: falta el timeout

::: respuesta
**Error de lógica: un fallo se disfraza de dato.** La línea 6: el `except` atrapa el `HTTPError` y devuelve `0.0`. Deje subir la excepción, o devuelva `None` y que decida quien llama.
:::

???
Es el ejercicio «Diagnostica el cliente». Un 0 no es un dato faltante: es un dato falso. En un momento se ve lo que le hace a una media.

Transición: antes, la segunda función: la que convierte cada fila.

## `a_registro` convierte cada fila, o la rechaza diciendo por qué

```python src/fuente.py {resaltar=3-10}
def a_registro(fila: dict) -> dict:
    …
    try:
        valor = float(texto)
    except ValueError:
        raise ValueError(f"valor no numérico {texto!r}") from None
    if not math.isfinite(valor) or valor <= 0:
        raise ValueError(f"valor fuera de rango {texto!r}")
    if desde > hasta:
        raise ValueError(f"vigencia invertida: {desde} > {hasta}")
    return {"valor": valor, "desde": desde, "hasta": hasta}
```

???
Lo que está en «…»: tomar `valor`, leer las dos fechas con `date.fromisoformat`, rechazar el campo que falta o la fecha mal escrita, y rechazar un valor que no sea texto ni número (un booleano tampoco). La función completa está en la sección 4. En la semana 4, Pydantic hará esto a partir de anotaciones de tipo.

Transición: probémosla con filas malas.

## Cada rechazo nombra el problema, y con datos colombianos el más visto es la coma decimal {fuente="Capítulo 2, §4: salida de usar_fuente.py"}

| La fila trae | `a_registro` responde |
|---|---|
| Ningún campo `valor` | falta el campo 'valor' |
| `"3.235,59"` | valor no numérico '3.235,59' |
| `"0"` | valor fuera de rango '0' |
| Desde el 5 y hasta el 4 | vigencia invertida: 2026-11-05 > 2026-11-04 |

> Con las 17 filas de noviembre salen 17 registros, ya con `float` y `date`.

???
Se puede tapar la segunda columna y pedir el mensaje de cada caso. «3.235,59» usa coma decimal y punto de miles: es el que más se ve con datos colombianos, y `float()` no lo entiende.

Transición: la misma trampa del cero aparece sin errores de red.

## Sin fila propia no quiere decir sin TRM {fuente="Capítulo 2, §4: huecos.py"}

```python huecos.py {resaltar=5-6}
dias = [date(2026, 11, 1) + timedelta(d) for d in range(30)]
vigente = {d: r["valor"] for r in registros for d in dias
           if r["desde"] <= d <= r["hasta"]}
# Error frecuente: tomar solo las fechas de inicio y rellenar el resto con 0
inicio = {r["desde"]: r["valor"] for r in registros}
con_ceros = [inicio.get(d, 0.0) for d in dias]
```

- Con la vigencia: **30 días** con TRM
- Con las fechas de inicio: **14 días** quedan en 0

???
La TRM de un sábado rige hasta el lunes o el martes, así que esos días no tienen fila propia. Se quitaron la lectura del archivo y los print. Pedir que estimen la media de cada serie.

Transición: esto es lo que hacen catorce ceros.

## Catorce ceros bajan la media de noviembre casi a la mitad {.dato cifra="1.794,98" fuente="Capítulo 2, §4: medido con la muestra de trm-api"}

La media con las vigencias es **3.355,76**. Un hueco no es un cero.

???
Cuando falta un dato, la marca honesta es None y una decisión explícita. Aquí la decisión correcta ni siquiera es imputar: es leer bien el intervalo de vigencia. Qué es una observación cuando la serie no es diaria es la pregunta del capítulo 7.

Transición: ¿y cuántas observaciones hay en toda la serie?

## Hay unos 12 780 días y la API da 8395 filas. ¿Qué dice la diferencia? {.pregunta tipo=E7 fuente="Capítulo 2, §4: consulta ejecutada el 2026-12-03"}

De diciembre de 1991 a noviembre de 2026.

- Que faltan datos de unos 4400 días
- Que la API corta la respuesta en 1000 filas
- Que una fila cubre a veces varios días
- Que hay días con dos TRM distintas

::: respuesta
**Que una fila cubre a veces varios días.** Fines de semana y festivos quedan dentro de la fila anterior: contar filas no es contar días. Y el conteo también llegó como texto.
:::

???
La consulta usa `$select` con count, min y max: la API agrega por usted. Antes de analizar una serie, pregunte cuántas filas tiene y desde cuándo.

Transición: el registro ya tiene tipos. Hay que guardarlo.

# JSON frente a pickle {seccion=serializacion}

> Su registro tiene un `float` y dos `date`. ¿Sobreviven al viaje?

???
Unos 22 minutos: la sección más larga.

Transición: qué es serializar.

## Serializar es volver texto o bytes un objeto para que viaje {fuente="Bray (2017), §3; Python Software Foundation (s. f.-a)"}

- Las dos opciones de la biblioteca estándar, **JSON** y **pickle**, no son intercambiables
- Un valor JSON es un objeto, un arreglo, un número, una cadena, `true`, `false` o `null`; no hay más
- Python convierte un `dict` en objeto, una lista *o una tupla* en arreglo y `None` en `null`
- Lo demás, como una fecha, hay que decidir cómo se escribe

???
Dejar la lista de tipos en el tablero: la pregunta siguiente se responde con ella.

Transición: un diccionario de ida y vuelta.

## Con `d = {"t": (1, 2), 3: None}`, ¿`json.loads(json.dumps(d)) == d`? {.pregunta tipo=E1}

Escriba el texto que produce `dumps`, el diccionario que devuelve `loads` y el resultado de la comparación.

::: respuesta
**`False`.** El texto es `'{"t": [1, 2], "3": null}'` y vuelve `{'t': [1, 2], '3': None}`: la tupla es ahora una lista y la clave `3`, la cadena `'3'`.
:::

???
Es la traza del material. Dar un minuto en parejas. La pista, si nadie la ve: fijarse en la tupla y en la clave numérica.

Transición: con una fecha es peor, porque ni siquiera sale.

## JSON pierde tres cosas en tres líneas: la fecha, la tupla y la clave {fuente="Python Software Foundation (s. f.-a), nota sobre las claves"}

```python json_ida_y_vuelta.py
registro = {"valor": 3182.99, "desde": date(2026, 10, 31),
            "hasta": date(2026, 11, 3)}
try:
    json.dumps(registro)
except TypeError as error:
    print("TypeError:", error)
texto = json.dumps({"valor": 3182.99, "desde": "2026-10-31",
                    "rango": (1, 2), 7: "siete"})
print(json.loads(texto))
#> TypeError: Object of type date is not JSON serializable
#> {'valor': 3182.99, 'desde': '2026-10-31', 'rango': [1, 2], '7': 'siete'}
```

???
Recortado: sin los import y sin el print del texto. La fecha no se pudo escribir, la tupla volvió como lista y la clave 7 volvió como "7", porque las claves de un objeto JSON siempre son cadenas.

Transición: por eso las reglas se escriben explícitas.

## Dos funciones explícitas escriben la fecha en ISO 8601 y la reconstruyen

```python src/fuente.py {resaltar=3-4,11-12}
def serializar(registros: list[dict]) -> str:
    return json.dumps(
        [{"valor": r["valor"], "desde": r["desde"].isoformat(),
          "hasta": r["hasta"].isoformat()} for r in registros],
        ensure_ascii=False,
    )

def deserializar(texto: str) -> list[dict]:
    return [
        {"valor": float(r["valor"]),
         "desde": date.fromisoformat(r["desde"]),
         "hasta": date.fromisoformat(r["hasta"])}
        for r in json.loads(texto)]
```

???
Se quitaron las docstrings y se compactó el final. Lo que se escribe de una forma se tiene que leer de la misma: son un par y se prueban juntas.

Transición: el viaje completo en una figura.

## Los tipos de Python solo existen en su programa: en el cable todo es texto {fuente="Capítulo 2, figura 2, con base en Bray (2017), §3"}

![El viaje de un dato de la TRM](recursos/m2/json-frente-a-pickle-1.svg){alto=320}

???
Recorrer las cuatro cajas: texto que llega, diccionario donde el valor sigue siendo texto, registro con float y date, y otra vez texto al salir. El componente «FiguraViaje» del material lo muestra.

Transición: la otra opción promete guardar la fecha sin pedir nada.

## pickle guarda la fecha sin pedir nada, pero no guarda todo {fuente="Python Software Foundation (s. f.-b), «Data stream format» y «What can be pickled and unpickled?»"}

```python pickle_prueba.py {resaltar=4,6}
registro = {"valor": 3182.99, "desde": date(2026, 10, 31)}
datos = pickle.dumps(registro)
print(pickle.DEFAULT_PROTOCOL, datos[:2])
print(pickle.loads(datos) == registro)
try:
    pickle.dumps(lambda x: x * 2)
except (pickle.PicklingError, AttributeError) as error:
    print(type(error).__name__)
#> 5 b'\x80\x05'
#> True
#> PicklingError
```

???
Escribe objetos de Python, no texto estándar. Desde Python 3.14 usa por defecto el protocolo 5, por eso los bytes empiezan así. Las funciones se guardan por su nombre completo, no por su código: quien las lea tiene que poder importar el mismo módulo, y una lambda no tiene nombre que guardar.

Transición: lo que de verdad importa está al leer.

## Nunca abra un pickle que no sea suyo: leerlo puede ejecutar código {.idea icono=fa-lock fuente="Python Software Foundation (s. f.-b), aviso inicial; scikit-learn developers (s. f.), §11.5"}

Y aun siendo suyo, scikit-learn no ofrece una manera soportada de cargar un modelo entrenado con otra versión.

???
Lo segundo es de scikit-learn developers (s. f.), §11.5. Lo van a usar en la semana 13, con las dos precauciones. Ejemplo para decir en voz alta: un compañero le pasa modelo.pkl por correo; no lo abre si no confía en su origen.

Transición: las dos, lado a lado.

## JSON sirve para comunicarse; pickle, para guardar lo propio {fuente="Python Software Foundation (s. f.-b), «Comparison with json», «What can be pickled and unpickled?» y aviso inicial; la última fila es criterio del curso"}

|  | JSON | pickle |
|---|---|---|
| Formato | Texto | Bytes propios de Python |
| Quién lo lee | Cualquier lenguaje | Solo Python, con los mismos módulos |
| Tipos | Solo los de JSON; lo demás se convierte a mano | Casi cualquier objeto de Python |
| Abrir uno ajeno | Sin riesgo de ejecutar código | Puede ejecutar código arbitrario |
| En este curso | Toda comunicación entre servicios | Guardar un modelo propio (semana 13) |

???
Leer la tabla por filas, rápido. Ahora un caso para decidir.

Transición: llega un pedido de otro equipo.

## Otro equipo, que trabaja en R, necesita la serie limpia de la TRM. ¿Cómo se la entrega? {.pregunta tipo=E8}

- En JSON, con las fechas en ISO 8601
- En un pickle: guarda las fechas sin trabajo extra
- En un pickle con protocolo 5
- Da igual: los dos guardan lo mismo

::: respuesta
**En JSON, con las fechas en ISO 8601.** Lo lee cualquier lenguaje y abrirlo no ejecuta código. El costo es decidir cómo viajan las fechas y documentarlo.
:::

???
Es la pregunta E8 de la sección 5.

Transición: falta llevar todo esto a su proyecto y probarlo.

# La fuente en su proyecto {seccion=practica}

> ¿Sus pruebas pasarían con el Wi-Fi apagado?

???
Unos 12 minutos y después la práctica guiada. Junta las secciones 6 y 7.

Transición: primero, la dependencia nueva.

## Esta semana entra `requests`, con su versión exacta {fuente="The pip developers (s. f.), «Pinning the package versions»; Thomas et al. (2021)"}

```text requirements.txt (trm-api, cap-02)
requests==2.34.2
pytest==9.2.0
mypy==2.4.1
types-requests==2.33.0.20261030
```

Usted fija las versiones, no la máquina.

???
Es el mismo requirements.txt de la semana 1. `types-requests` son las anotaciones de tipo que usa mypy. Fijar versiones supone que nadie cambia un paquete sin subir su número. Si pip se niega con «externally-managed-environment», no es una falla: es la PEP 668; active su `.venv` y reintente.

Transición: con la dependencia instalada, arme el camino completo.

## ¿En qué orden va el camino de un dato desde la API hasta el texto JSON? {.pregunta tipo=E5}

| | Línea del programa |
|---|---|
| A | `filas = respuesta.json()` |
| B | `texto = serializar(registros)` |
| C | `respuesta = requests.get(URL, params=params, timeout=10)` |
| D | `registros = [a_registro(f) for f in filas]` |
| E | `respuesta.raise_for_status()` |

::: respuesta
**C, E, A, D, B.** Pedir, comprobar, leer, validar y serializar: no se convierte a JSON una respuesta que puede ser un error, ni se valida lo que no se ha leído.
:::

???
Es el ejercicio de ordenar de la sección 6. Resume el programa de la clase en cinco líneas.

Transición: ¿cómo probar eso si la API se cae?

## Las pruebas cambian `requests.get` por una respuesta falsa {fuente="Capítulo 2, §7: tests/test_fuente.py de trm-api"}

```python tests/test_fuente.py {resaltar=9-10}
class RespuestaFalsa:
    def __init__(self, cuerpo, estado=200):
        self.cuerpo, self.status_code = cuerpo, estado
    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"{self.status_code}")

def test_pedir_trm_no_esconde_un_error(monkeypatch):
    monkeypatch.setattr(fuente.requests, "get",
        lambda *a, **k: RespuestaFalsa({"code": "dataset.missing"}, 404))
    with pytest.raises(requests.HTTPError):
        fuente.pedir_trm(date(2026, 11, 1), date(2026, 11, 30))
```

???
Una prueba que llama a la API real falla cuando la API cae, tarda o cambia sus datos, y no se sabe si el error es propio. Se quitaron los import y el método json() de la clase. La otra prueba lee una muestra congelada, la respuesta real de noviembre sin cambios: 17 registros. La muestra es CC BY-SA 4.0 (Creative Commons, §3(a)): si la comparte, conserve el creador y el aviso de la licencia.

Transición: ahora su turno.

## El reto: la fuente de la TRM en su proyecto

::: flujo
1. **`src/fuente_trm.py`** — Pedir un rango con `timeout` y `raise_for_status`; convertir cada fila o lanzar `ValueError`
2. **La muestra** — Un mes terminado en `tests/datos/`, sin cambios, con su origen y licencia
3. **Tres pruebas sin red** — La consulta que se arma, el error que no se esconde y la conversión
4. **`requirements.txt`** — `requests` con su versión exacta
5. **Commits** — Con sentido, y súbalos
:::

**Entregas:** el enlace al repositorio. Es la práctica con el tiempo restante de la sesión.

???
Su proyecto la necesita: la capa macroeconómica usa el dólar. Cómo saber que está bien: con el Wi-Fi apagado, `python -m pytest` pasa entero; una fila con «3.235,59» o sin valor da un ValueError que dice qué está mal; un 404 o 503 lanza error, no una lista vacía ni un 0; `mypy src` no encuentra errores. Si se atascan, comparar con la etiqueta `cap-02`, pero escribir su versión. En el trabajo autónomo: probar la conexión a la fuente de datos de su proyecto con una petición, y entregar la respuesta guardada en JSON y una tabla de sus campos con el tipo con que llegan (sección 1).

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- El texto se vuelve dato **en su código**: se convierte y se valida, o se rechaza diciendo por qué
- Se pide con `timeout` y el error sube: ni lista vacía ni 0.0
- Un hueco no es un cero: cada fila de la TRM es un intervalo de vigencia
- Se guarda en JSON con fechas ISO 8601; un pickle ajeno no se abre
- Con pruebas sin red, una caída de la API no se confunde con un error suyo

???
Volver a lo que respondieron al principio: «con float» era solo una línea de la respuesta. Para confiar en el dato hay que pedir bien, leer el código de estado, validar y no inventar lo que falta. Puente a la semana 3: los registros sueltos se reunirán en `SerieTRM`, su primera clase.
