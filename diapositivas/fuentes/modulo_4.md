---
modulo: ../../4_Python_para_APIS_IA_Pydantic.html
agenda: si
duracion: 90
---

<!--
  Semana 4 · Pydantic: validación declarativa. Hecha el 2026-12-21 sobre el capítulo reescrito
  (trm-api en la etiqueta cap-04). 90 minutos de exposición. El capítulo declara la semana 4
  como estudio autónomo, sin sesión: esta presentación es para cuando se dé en clase.

  El arco:
  · La pregunta: la dataclass de la semana pasada aceptó valor="tres mil" y desde="ayer" sin
    decir nada. ¿Quién revisa lo que entra, y qué lee quien mandó el dato malo?
  · Lo que hace falta: un modelo que convierte la fila de texto (1), saber cuándo convertir y
    cuándo no (2), distinguir un hueco de un cero (3), reglas propias (4), la ida y vuelta y el
    contrato (5) y el error que se devuelve como 422 (6). La práctica (7) cierra.
  · La respuesta, en el cierre: las anotaciones de un modelo sí se cumplen; lo que no cumple
    el modelo se rechaza, y el error dice qué está mal, dónde y con qué dato.

  Quedan en el material: la forma Field(...) sin Annotated (§2), la sección 9 de consulta
  (DataFrames y TypeAdapter), el emparejamiento de errores (§7) y las preguntas de la síntesis
  que no se proyectan.
-->

## Su programa aceptó «tres mil» como valor sin protestar. ¿Quién revisa lo que entra? {.gancho etiqueta="La pregunta de hoy"}

Y también `desde="ayer"`: una dataclass usa las anotaciones de tipo para escribir su `__init__`, no para revisarlas.

???
Es la apertura del capítulo: la ObservacionTRM de la semana pasada. La validación seguía viviendo en a_registro, la función escrita a mano en la semana 2. Preguntar: ¿dónde revisarían el dato y qué le dirían a quien lo mandó? Anotar las respuestas en el tablero; el cierre vuelve a ellas.

Transición: esta semana la observación pasa a ser un modelo de Pydantic.

# De la fila de texto al modelo {seccion=modelo}

> La API manda todo como texto. ¿Qué tiene que salir del otro lado?

???
Unos 14 minutos. Las mismas tres anotaciones de la dataclass, pero ahora se cumplen.

Transición: veamos la clase.

## Un modelo es una clase que hereda de `BaseModel` y anota sus campos {fuente="Pydantic (s. f.-e), «The annotated pattern»; Pydantic (s. f.-a), «AliasPath and AliasChoices»"}

```python src/modelos.py (primera parte) {resaltar=4-8}
class ObservacionTRM(BaseModel):
    """Una fila de la TRM: un valor vigente entre dos fechas (inclusive)."""

    valor: Annotated[float, Field(gt=0, allow_inf_nan=False)]
    desde: Annotated[date, Field(
        validation_alias=AliasChoices("desde", "vigenciadesde"))]
    hasta: Annotated[date, Field(
        validation_alias=AliasChoices("hasta", "vigenciahasta"))]
```

- `Annotated`: es un `float`, mayor que cero y finito
- `AliasChoices`: el campo se llena con `desde` o con `vigenciadesde`; si llegan las dos, gana la primera

???
Se quitaron los import y se partieron las líneas de desde y hasta. No hay __init__: lo escribe Pydantic, como lo escribía @dataclass. Para un revisor de tipos como mypy, valor sigue siendo un float; Pydantic usa lo demás para validar. La otra forma, con = Field(...), se ve en muchos tutoriales y está en la sección 2.

Transición: ahora, una fila tal como llega de la API.

## La fila cruda de la API entra directo, sin función de conversión {columnas=1:1 .arriba fuente="Capítulo 4, §2: ejecutado con los datos de trm-api"}

```python usar_modelo.py
print(filas[0])
obs = ObservacionTRM.model_validate(filas[0])
print(repr(obs))
```

```text Lo que llega
{'valor': '3182.99', 'unidad': 'COP',
 'vigenciadesde': '2026-10-31T00:00:00.000',
 'vigenciahasta': '2026-11-03T00:00:00.000'}
```

|||

```text Lo que queda
ObservacionTRM(valor=3182.99,
  desde=datetime.date(2026, 10, 31),
  hasta=datetime.date(2026, 11, 3))
```

- `model_validate` recibe el diccionario tal como lo devolvió la API

???
Se quitaron los import y la lectura de trm_2026_11.json; las salidas se partieron en varias líneas. Pedir que nombren las diferencias entre las dos columnas antes de pasar. En cap-04, construir_serie hace model_validate con cada fila y a_registro sobra; las pruebas de la serie no cambiaron.

Transición: el mismo recorrido, en una figura que incluye la salida.

## El modelo recibe texto, guarda tipos de Python y devuelve algo que viaja {.plena fuente="Superintendencia Financiera de Colombia (2017), conjunto 32sa-8pi3; capítulo 4, §2 y §6"}

![La primera fila de la muestra de noviembre, de texto a modelo y del modelo a algo que se puede enviar](recursos/m4/modelo-1.svg){alto=440}

???
Es la figura 1; la fila es la vigente desde el 31 de octubre. El material trae la versión interactiva (FiguraTextoModelo). La caja de la derecha, model_dump, se ve en la sección de serialización.

Transición: tres cosas que pasaron y que no son obvias.

## Convierte, ignora lo que sobra y exige los nombres {fuente="Pydantic (s. f.-h), «Data conversion», «Extra data» y «Validating data»"}

::: tarjetas {columnas=3}
### Convierte
`"3182.99"` se volvió `3182.99` y el texto de la fecha, un `date`. Lo hace a propósito.
### Ignora
`unidad` desapareció: por defecto, un modelo no protesta si le llegan datos de más.
### Pide nombres
`ObservacionTRM(3182.99, …)` da `TypeError`; hay que escribir `valor=3182.99, …`.
:::

???
Es la lectura línea por línea de la sección 2. El TypeError es una diferencia con la dataclass: BaseModel.__init__() no acepta los campos por posición.

Transición: si convierte, ¿hasta dónde convierte?

## ¿Qué pasa con `True` y con `"3.235,59"` en el campo `valor`? {.pregunta tipo=E2}

- Los dos se rechazan
- `True` da 1.0; `"3.235,59"` se rechaza
- `True` se rechaza; `"3.235,59"` da 3235.59
- Los dos se aceptan y quedan como texto

::: respuesta
**`True` da 1.0; `"3.235,59"` se rechaza.** En modo laxo, un booleano se acepta en un campo `float`; el texto con punto de miles y coma decimal no es un número válido para Python.
:::

???
Es la E2 de la sección 2, sobre el modelo de la primera parte, sin validadores. Pedir voto antes de revelar. Las dos cosas son malas para la TRM; la sección de validadores las arregla.

Transición: la salida completa de la prueba.

## El modo laxo acepta más de lo que parece {fuente="Pydantic (s. f.-c), tabla de float; capítulo 4, §2: predice.py"}

| Llega en `valor` | Resultado |
|---|---|
| `' 3235.59 '` | `3235.59` |
| `3235` | `3235.0` |
| `'3_235.59'` | `3235.59` |
| `True` | `1.0` |
| `'3.235,59'` | rechazado: `float_parsing` |
| `'1e3'` | `1000.0` |

???
Para un float, un texto se acepta si es un número válido, con espacios al inicio o al final, o con guiones bajos. Señalar True -> 1.0: nadie quiso decir que la TRM fuera un peso.

Transición: ¿y si no queremos que convierta?

# Modo laxo y modo estricto {seccion=estricto}

> A veces se prefiere un error a una conversión. ¿Siempre?

???
Unos 8 minutos. En parámetros de una URL, encabezados HTTP o variables de entorno, todo llega como texto: ahí convertir es útil.

Transición: pedir el modo estricto es un argumento.

## En modo estricto, el modelo rechaza la fila de la propia API {columnas=1:1 .arriba fuente="Pydantic (s. f.-j), introducción; capítulo 4, §3: estricto.py"}

```python estricto.py {resaltar=6}
fila = {"valor": "3182.99", "unidad": "COP",
        "vigenciadesde": "2026-10-31T00:00:00.000",
        "vigenciahasta": "2026-11-03T00:00:00.000"}
print(ObservacionTRM.model_validate(fila))
try:
    ObservacionTRM.model_validate(fila, strict=True)
except ValidationError as error:
    for e in error.errors():
        print(e["loc"], e["type"], "|", e["msg"])
```

|||

```text La salida en modo estricto
('valor',) float_type
    | Input should be a valid number
('vigenciadesde',) date_type
    | Input should be a valid date
('vigenciahasta',) date_type
    | Input should be a valid date
```

Esta API manda los números y las fechas como texto.

???
La primera llamada, en modo laxo, devuelve el objeto; la salida de la derecha es la de la segunda, con cada línea partida en dos. En modo estricto casi siempre solo se aceptan valores que ya son del tipo del campo. Matiz: con JSON es menos estricto; las fechas se aceptan como texto aun así.

Transición: entonces, ¿dónde ponerlo?

## Lee la TRM de la API y recibirá JSON de clientes. ¿Dónde pone el modo estricto? {.pregunta tipo=E8}

- En todo el modelo, para que las dos entradas queden igual de protegidas
- En ninguna parte: convertir siempre es lo más cómodo para quien envía
- Solo en el campo donde una conversión cambiaría el sentido del dato
- Solo al leer la API, porque es la fuente menos confiable de las dos

::: respuesta
**Solo en el campo donde una conversión cambiaría el sentido del dato.** Estricto en todo rompe la lectura de la API; laxo en todo deja pasar `True` como 1.0.
:::

???
Es la E8 de la sección 3. Pydantic admite el modo estricto por llamada, por modelo o por campo. Antes de usarlo, revisar la tabla de conversiones para su tipo y su origen de datos.

Transición: la regla que queda.

## Laxo por defecto; estricto o un validador justo donde la conversión engaña {.idea}

Las restricciones van donde importan: mayor que cero, finito y las fechas en orden.

???
Es la decisión de trm-api. Dejarla unos segundos.

Transición: hay un dato que no se arregla convirtiendo: el que no está.

# Un hueco no es un cero {seccion=faltantes}

> La TRM de un sábado rige hasta el lunes o el martes. ¿Qué escribe usted en esos días?

???
Unos 14 minutos. En la semana 2 se vio que esos días no tienen fila propia. Dejar que contesten: casi siempre aparece «un cero».

Transición: primero, cómo dice un modelo que algo puede faltar.

## Obligatorio, opcional y anulable son tres cosas distintas {columnas=3:2 .arriba fuente="Pydantic (s. f.-h), «Basic model usage»"}

```python faltantes.py {resaltar=3-4 tam=0.9}
class Dia(BaseModel):
    fecha: date
    trm: float | None        # obligatorio, pero puede venir vacío
    nota: str = ""           # opcional: si no viene, vale ""

print(Dia(fecha="2026-11-01", trm=None))
try:
    Dia(fecha="2026-11-01")
except ValidationError as error:
    e = error.errors()[0]
    print(e["type"], e["loc"])
```

|||

- Sin valor por defecto: obligatorio
- `float | None`: admite `None`, pero hay que mandarlo

::: revelar
```text
fecha=datetime.date(2026, 11, 1)
    trm=None nota=''
missing ('trm',)
```
:::

???
Antes de revelar, preguntar qué imprime la segunda llamada: muchos esperan que float | None lo vuelva opcional. Se quitaron los import; la primera línea de la salida se partió en dos.

Transición: ¿qué pasa si el hueco se llena con un cero?

## Rellenar con 0 los días sin fila hunde la media de noviembre {fuente="Capítulo 4, figura 2: cifras ejecutadas en el capítulo 2; Superintendencia Financiera de Colombia (2017), conjunto 32sa-8pi3"}

![TRM media de noviembre de 2026 con la vigencia de cada fila y con ceros](recursos/m4/sesgo.json){alto=410}

???
Es la figura 2. Noviembre de 2026 tiene 30 días y 14 no tienen fila propia: los cubre la vigencia de la fila anterior. No falta un solo número en la tabla y aun así la media se desploma.

Transición: en una cifra.

## Cae la media de noviembre al poner 0 donde no había fila {.dato cifra="47 %" fuente="Capítulo 4, figura 2: de 3355,76 a 1794,98 pesos por dólar"}

Un 0 es un dato: dice que la TRM fue cero, y eso nunca pasó.

???
Para el hueco, lo honesto es None, que obliga a quien calcula a decidir. Aquí lo correcto ni siquiera es imputar: hay que leer bien el intervalo de vigencia de cada fila, que es la pregunta del capítulo 7.

Transición: cuidado, None tampoco es NaN.

## `NaN` sí es un `float`, y por eso se cuela en las cuentas {columnas=3:2 .arriba fuente="Python Software Foundation (s. f.), math.nan"}

```python nan.py
class Libre(BaseModel):
    valor: float

print(Libre(valor="nan").valor)
print(math.nan == math.nan, math.isnan(math.nan))
print(statistics.mean([3182.99, math.nan, 3235.59]))
try:
    statistics.mean([3182.99, None, 3235.59])
except TypeError as error:
    print("TypeError:", error)
```

```text
nan
False True
nan
TypeError: can't convert type 'NoneType' to numerator/denominator
```

|||

- La media con un `NaN` da `NaN`, sin error
- No es igual ni a sí mismo: se detecta con `math.isnan()`
- Con `None`, la cuenta falla en voz alta

???
Libre no tiene restricciones: acepta el texto "nan". La confusión viene de pandas, que en columnas de números de NumPy representa el faltante con NaN. Un modelo de Pydantic trabaja del lado de Python, así que ahí se ve None.

Transición: ¿lo detiene la restricción gt=0?

## `ObservacionTRM` ya lleva `gt=0`. ¿Para qué además `allow_inf_nan=False`? {.pregunta etiqueta="Pregunta para la clase"}

- Porque `gt=0` deja pasar el texto `"nan"`.
- Para que `"inf"` no entre: `gt=0` lo deja.
- Porque un `float` de Python no puede ser `NaN`.
- Para que pandas no convierta `None` en `NaN`.

::: respuesta
**Para que `"inf"` no entre: `gt=0` lo deja.** El `"nan"` ya se rechaza, porque ninguna comparación con `NaN` es verdadera; el infinito es mayor que 0 y pasa.
:::

???
Es la pregunta de «Comprueba lo que entendiste». En nan.py, Positivo responde greater_than con "nan" y acepta "inf". Con allow_inf_nan=False los dos se rechazan con finite_number.

Transición: para lo que Field no cubre, están los validadores.

# Validadores y configuración {seccion=validadores}

> `"3.235,59"` es un número válido para quien lo escribió. ¿Cómo se lo enseña al modelo?

???
Unos 20 minutos: la sección más larga. Field cubre rangos, longitudes y patrones; para lo demás están los validadores.

Transición: la primera decisión es cuándo corre.

## El momento del validador decide qué recibe {fuente="Pydantic (s. f.-m), «Field validators», «Model validators» y «Raising validation errors»"}

::: tarjetas {columnas=3}
### `mode="before"`
Corre antes de convertir: recibe el dato crudo, que puede ser cualquier cosa. Es el lugar para limpiar.
### `mode="after"`
El modo por defecto: el valor ya tiene su tipo. Sirve para reglas sobre un `float`.
### `model_validator`
Con `mode="after"`, mira dos campos a la vez: recibe la instancia y tiene que devolverla.
:::

???
Para avisar de un problema, un validador lanza ValueError; Pydantic lo convierte en un error de validación.

Transición: comprobar el orden con una traza.

## Con `Traza(valor="3182.99")`, ¿qué recibe cada validador, en orden? {.pregunta tipo=E1}

```python {tam=0.82}
class Traza(BaseModel):
    valor: float = Field(gt=0)

    @field_validator("valor", mode="before")
    @classmethod
    def antes(cls, v):
        print("before:", repr(v))
        return v
```

|||

```python {tam=0.82}
    @field_validator("valor", mode="after")
    @classmethod
    def despues(cls, v):
        print("after:", repr(v))
        return v

    @model_validator(mode="after")
    def modelo(self):
        print("model_validator:", repr(self.valor))
        return self

Traza(valor="3182.99")
```

::: respuesta
`before` recibe `'3182.99'`; Pydantic convierte y revisa `gt=0`; `after` y el `model_validator` ven `3182.99`.
:::

???
Es la traza de la sección 5; escribir cada valor como lo mostraría repr, con o sin comillas. Pista: el validador before ve el dato antes de que nadie lo toque.

Transición: ahora un validador before con un fallo.

## Con `"3235,59"` funciona; con `"3.235,59"` da `float_parsing`. ¿Qué falla? {.pregunta tipo=E3 columnas=1:1}

```python
@field_validator("valor", mode="before")
@classmethod
def coma_decimal(cls, v):
    if isinstance(v, str):
        return v.replace(",", ".")
    return v
```

|||

- Error de sintaxis: le falta el decorador `@staticmethod` a la función.
- Error de lógica: cambia la coma, pero deja el punto de miles.
- Error de tipo: un validador `before` nunca recibe el dato como texto.
- Error de orden: tendría que ser un validador `after`, no uno `before`.

::: respuesta
**Error de lógica: cambia la coma, pero deja el punto de miles.** `"3.235,59"` pasa a `"3.235.59"`, que no es un número.
:::

???
Es el ejercicio «Detecta el error» de la sección 5: la línea es el return. Aun bien escrito, el validador tiene un límite: "3.235", sin coma, entra como 3,235 pesos; lo detecta una regla de rango, que es tema del capítulo 7.

Transición: así queda en trm-api.

## `trm-api` limpia antes de convertir y revisa las fechas al final {.denso}

```python src/modelos.py (trm-api, cap-04) {resaltar=4-7,13}
    @field_validator("valor", mode="before")
    @classmethod
    def numero_colombiano(cls, v: object) -> object:
        if isinstance(v, bool):
            raise ValueError("un booleano no es una TRM")
        if isinstance(v, str) and "," in v:
            return v.replace(".", "").replace(",", ".")
        return v

    @model_validator(mode="after")
    def vigencia_en_orden(self) -> "ObservacionTRM":
        if self.desde > self.hasta:
            raise ValueError(f"vigencia invertida: {self.desde} > {self.hasta}")
        return self
```

???
Se quitó la docstring de numero_colombiano. Primero rechaza booleanos, antes de que el modo laxo los vuelva 1.0; solo quita puntos si hay coma, así "3182.99", el formato de la API, no se toca.

Transición: probarlo con datos buenos y malos.

## Lo que escriba en el `ValueError` es lo que leerá quien use su API {fuente="Pydantic (s. f.-b), frozen; capítulo 4, §5: validadores.py"}

| Se intenta | Sale |
|---|---|
| `"valor": "3.235,59"` | `3235.59` |
| `"valor": True` | `value_error`: «Value error, un booleano no es una TRM» |
| Vigencia del 5 al 4 de noviembre | `value_error`: «Value error, vigencia invertida: 2026-11-05 > 2026-11-04» |
| `obs.valor = 0.0` | `frozen_instance` |
| Dos observaciones iguales en un conjunto | `len` da `1` |

???
Pydantic antepone «Value error, » al texto del validador: conviene que diga qué está mal y con qué dato. Las dos últimas filas salen de model_config = ConfigDict(frozen=True): la observación es inmutable y, como sus campos son hashables, cabe en un conjunto.

Transición: ¿y si el modelo no es inmutable?

## Por defecto, Pydantic valida al crear el objeto, no al cambiarlo {columnas=1:1 .arriba fuente="Pydantic (s. f.-b), validate_assignment"}

```python asignacion.py {resaltar=5 tam=0.9}
class Suelta(BaseModel):
    valor: float

class Vigilada(BaseModel):
    model_config = ConfigDict(validate_assignment=True)
    valor: float
```

|||

```python {tam=0.9}
s = Suelta(valor=3182.99)
s.valor = "tres mil"          # nadie lo revisa
print(repr(s.valor))

v = Vigilada(valor=3182.99)
try:
    v.valor = "tres mil"
except ValidationError as error:
    print(error.errors()[0]["type"])
```

::: revelar
```text
'tres mil'
float_parsing
```
:::

???
Preguntar qué imprime cada bloque antes de revelar. validate_assignment está apagado por defecto.

Transición: otra trampa del float, los decimales.

## Si la regla es de decimales, el tipo es `Decimal`, no `float` {columnas=3:2 .arriba fuente="Pydantic (s. f.-e), «Field constraints»"}

```python decimales.py {resaltar=5}
class ConFloat(BaseModel):
    valor: Annotated[float, Field(gt=0)]

class ConDecimal(BaseModel):
    valor: Annotated[Decimal, Field(gt=0, decimal_places=2)]

print(ConFloat(valor="3182.995").valor)
print(ConDecimal(valor="3182.99").valor)
```

```text
3182.995
3182.99
```

|||

- `ConDecimal(valor="3182.995")` da `decimal_max_places`
- `trm-api` usa `float`: calcula rendimientos, no lleva cuentas
- Dinero que se suma y se cuadra: `Decimal`

???
Un float no guarda «dos decimales»: guarda el número binario más cercano. La TRM se publica con dos decimales. Se quitaron los import y el try.

Transición: el dato ya entró y está revisado; ahora tiene que salir.

# Ida, vuelta y contrato {seccion=serializacion}

> En la semana 2 usted escribió `serializar` y `deserializar` a mano. ¿Hace falta todavía?

???
Unos 11 minutos.

Transición: el modelo ya sabe hacerlo.

## El modelo sale a JSON y vuelve a entrar igual {fuente="Pydantic (s. f.-i), «JSON mode»; Pydantic (s. f.-f), «Json Parsing»; capítulo 4, §6"}

```python serializar.py {resaltar=5}
print(obs.model_dump())
print(obs.model_dump(mode="json"))
texto = obs.model_dump_json()
print(texto)
print(ObservacionTRM.model_validate_json(texto) == obs)
```

```text
{'valor': 3182.99, 'desde': datetime.date(2026, 10, 31),
                   'hasta': datetime.date(2026, 11, 3)}
{'valor': 3182.99, 'desde': '2026-10-31', 'hasta': '2026-11-03'}
{"valor":3182.99,"desde":"2026-10-31","hasta":"2026-11-03"}
True
```

???
Se quitó la lectura del archivo y se partió la primera línea de salida. model_dump da un diccionario de Python; con mode="json" solo tipos que JSON entiende; model_dump_json va directo al texto. Las claves de salida son los nombres de los campos, y al leer acepta también los de la API. La prueba de ida y vuelta vive en tests/test_modelos.py.

Transición: ordenar el recorrido completo.

## De la API a un texto JSON y de vuelta: ¿en qué orden? {.pregunta tipo=E5}

```python
otra = ObservacionTRM.model_validate_json(texto)
filas = FuenteDatosGov().pedir(desde, hasta)
assert otra == obs
texto = obs.model_dump_json()
obs = ObservacionTRM.model_validate(filas[0])
```

::: respuesta
Pedir las filas, `model_validate`, `model_dump_json`, `model_validate_json` y el `assert`.
:::

???
Es el ejercicio «Ordena la ida y la vuelta» de la sección 6. Pista: no se puede validar lo que todavía no ha llegado, ni leer un texto que no se ha escrito.

Transición: el modelo sirve para algo más que validar.

## El mismo modelo publica un esquema JSON de sus datos {columnas=3:2 .arriba fuente="Pydantic (s. f.-g), introducción y «Generating JSON Schema»"}

```json model_json_schema() {resaltar=2,5}
{
  "description": "Una fila de la TRM: …",
  "properties": {
    "valor": {
      "exclusiveMinimum": 0,
      "title": "Valor",
      "type": "number"
    },
    "desde": { "format": "date", … "type": "string" },
    …
  },
  "required": [ "valor", "desde", "hasta" ],
  …
}
```

|||

- La docstring quedó como `description`
- `gt=0` quedó como `exclusiveMinimum`
- Cumple JSON Schema 2020-12 y OpenAPI 3.1.0

???
Salida recortada: la completa está en la sección 6. En la semana 6, FastAPI genera estos esquemas a partir de los modelos y los usa en la documentación automática de la API.

Transición: de ahí la idea de la sección.

## Lo que usted escribe en el modelo es lo que su API promete {.idea icono=fa-file-contract fuente="Ramírez (s. f.-b), «Results»"}

Tipos, restricciones y docstring llegan a la documentación que leerá quien la use.

???
Enlazar con la semana 6.

Transición: y quien la use también va a leer los errores.

# Del ValidationError al 422 {seccion=errores}

> Cuando falle, del otro lado habrá alguien a quien no le puede explicar nada en persona. ¿Qué va a leer?

???
Unos 17 minutos.

Transición: probar con tres problemas a la vez.

## Un solo `ValidationError` trae todos los errores a la vez {fuente="Pydantic (s. f.-h), «Error handling»; capítulo 4, §7: errores.py"}

```python errores.py
try:
    ObservacionTRM.model_validate(
        {"valor": "tres mil", "vigenciadesde": "ayer"})
except ValidationError as error:
    print(error.error_count(), "errores")
```

::: revelar
| `type` | `loc` | `msg` |
|---|---|---|
| `float_parsing` | `["valor"]` | Input should be a valid number, … |
| `date_from_datetime_parsing` | `["vigenciadesde"]` | Input should be a valid date or datetime, … |
| `missing` | `["hasta"]` | Field required |
:::

???
La salida empieza con «3 errores»; la tabla resume el JSON completo, con los mensajes cortados, que está en la sección 7. Preguntar cuántos errores esperan antes de mostrar la tabla. loc dice vigenciadesde, el nombre con que llegó el dato.

Transición: cada error es un diccionario.

## Cada error dice qué pasó, dónde y con qué dato {fuente="Pydantic (s. f.-d), tabla de ErrorDetails"}

| Campo | Qué dice | En la salida |
|---|---|---|
| `type` | El tipo de error, para un programa | `float_parsing`, `missing` |
| `loc` | Dónde está; el primer elemento es el campo | `["vigenciadesde"]` |
| `msg` | La explicación, para una persona | `Field required` |
| `input` | El valor que se rechazó | `"tres mil"` |
| `ctx` | Opcional: datos para armar el mensaje | `{"error": "input is too short"}` |
| `url` | Enlace a la documentación del error | se omitió: `include_url=False` |

???
type es para el código que consume la API; msg, para la persona. Un ValueError de un validador llega como value_error.

Transición: el tercer error tiene algo raro en input.

## `loc: ["hasta"]`, `missing` e `input` con todo el diccionario. ¿Qué le dice? {.pregunta tipo=E7}

- Que `hasta` llegó, pero con un valor vacío o nulo
- Que el campo `hasta` no llegó con ninguno de sus nombres
- Que el campo `hasta` trae una fecha escrita en otro formato
- Que el modelo no reconoce el nombre de la API, `vigenciahasta`

::: respuesta
**Que el campo `hasta` no llegó con ninguno de sus nombres.** Ni `hasta` ni `vigenciahasta`; como no hay valor que mostrar, `input` trae lo que sí llegó.
:::

???
Es la E7 de la sección 7. Así, quien recibe el error sabe qué faltó y qué mandó.

Transición: ahora, el mismo modelo detrás de una API.

## Con anotar el parámetro, FastAPI ya valida con su modelo {fuente="Capítulo 4, §7: adelanto de la semana 6, FastAPI 0.165.2"}

```python fastapi_422.py (adelanto de la semana 6) {resaltar=4}
app = FastAPI()

@app.post("/observaciones")
def crear(obs: ObservacionTRM) -> ObservacionTRM:
    return obs
```

Se le envían tres cuerpos: uno bueno, uno con `"valor": "tres mil"` y un JSON sin cerrar la llave.

???
Se quitaron los import y el cliente de prueba (TestClient), que están en la sección 7. Dejar la predicción para la siguiente diapositiva.

Transición: ¿qué código responde al JSON roto?

## El cuerpo de la petición no es JSON válido. ¿Qué responde FastAPI 0.165.2? {.pregunta etiqueta="Pregunta para la clase"}

- 400, porque la sintaxis está mal formada.
- 500, porque el servidor no pudo leer.
- 422, con un error de tipo `json_invalid`.
- 415, porque el contenido no es JSON.

::: respuesta
**422, con un error de tipo `json_invalid`.** FastAPI trata el JSON roto como un error de validación de la petición.
:::

???
Muchos dirán 400, y tienen la semántica general de HTTP de su lado: en RFC 9110, el 400 es para lo que el servidor percibe como error del cliente, por ejemplo una sintaxis mal formada, y el 422 para un contenido con sintaxis correcta que no puede procesar (Fielding et al., 2022, §15.5.1 y §15.5.21). Lo que hace FastAPI es otra cosa.

Transición: los tres resultados.

## FastAPI responde 422 al dato malo y también al JSON roto {fuente="Ramírez (s. f.-a), «Override request validation exceptions»; capítulo 4, §7: FastAPI 0.165.2"}

| Cuerpo enviado | Código | `type` | `loc` |
|---|---|---|---|
| Los tres campos bien | 200 | — | — |
| `"valor": "tres mil"` | 422 | `float_parsing` | `["body", "valor"]` |
| JSON sin cerrar | 422 | `json_invalid` | `["body", 42]` |

> Cada `loc` empieza con `"body"`: el error está en el cuerpo de la petición.

???
Por dentro, FastAPI lanza un RequestValidationError que ya tiene su manejador por defecto, y se puede reemplazar si la API necesita otra respuesta.

Transición: el recorrido completo de un dato malo.

## Un dato malo recorre cuatro pasos hasta volverse un 422 {fuente="Con base en Pydantic (s. f.-d), introducción, y la ejecución de la sección 7 con FastAPI 0.165.2"}

::: flujo
1. **Llega el cuerpo** — Si no es JSON válido, el error es `json_invalid`
2. **El modelo valida** — Tipos, restricciones y sus validadores, campo por campo
3. **`ValidationError`** — Una sola excepción con todos los errores
4. **Respuesta 422** — La lista va en `detail`, sin `url` y con `"body"` al inicio de cada `loc`
:::

???
Es la figura 3; el componente FlujoValidacion422 está en el material.

Transición: ahora, sobre su proyecto.

# Su proyecto {seccion=practica}

> ¿Puede provocar a propósito cada error que su API podría devolver?

???
Unos 6 minutos.

Transición: el reto de la semana.

## El reto: modelos de entrada y de salida, con cada error provocado

::: flujo
1. **Entrada** — `src/modelos.py`: `Annotated`, alias, un validador `before` y un `model_validator`
2. **Salida** — Un segundo modelo: lo que su API devolverá en la semana 6
3. **Reemplazo** — `model_validate` y `model_dump_json` en lugar de sus funciones
4. **Pruebas** — Una por tipo de error, la de ida y vuelta y una del esquema
5. **Entrega** — Commits con sentido y el enlace al repositorio
:::

Bien hecho: con el Wi-Fi apagado, `python -m pytest` pasa entero y provoca al menos cinco errores distintos.

???
Es el reto de la sección 8. Entre los cinco: missing, json_invalid y un value_error propio. Además: la fila cruda entra sin conversión a mano, la ida y vuelta devuelve el mismo objeto, mypy src no encuentra errores y pydantic está fijado en requirements.txt. Se puede comparar con la etiqueta cap-04 de trm-api, pero cada quien escribe su versión. Si su proyecto trabaja con DataFrames, la sección 9 muestra cómo validarlos.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- Quien revisa es el modelo: sus anotaciones **sí se cumplen**, al crear el objeto
- Laxo por defecto, y un validador donde la conversión engaña
- Un hueco es `None`, no 0: **poner 0 mueve la media**
- El dato que no cumple el modelo no pasa: sale un error con `type`, `loc`, `msg` e `input`
- En FastAPI ese error es un **422**, también con el JSON roto

???
Volver a las respuestas del tablero: la revisión no va en una función escrita a mano, sino en el modelo, y quien mandó «tres mil» lee qué está mal, dónde y con qué dato. En la semana 5, trm-api tiene su primer servicio web y cada respuesta sale de un ObservacionTRM.
