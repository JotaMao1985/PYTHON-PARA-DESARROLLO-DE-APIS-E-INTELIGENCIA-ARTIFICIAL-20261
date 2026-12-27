---
modulo: ../../7_Python_para_APIS_IA_Data_Validation.html
agenda: si
duracion: 90
---

<!--
  Semana 7 · Validación avanzada de datos. Rehecha desde cero el 2026-12-21 sobre el capítulo
  reescrito (trm-api en la etiqueta cap-07).

  El arco:
  · La pregunta: ¿dieciséis rendimientos alcanzan para un VaR al 95 %? Y si no, ¿cómo se niega el
    servicio y cómo lo explica?
  · Lo que hace falta: distinguir lo imposible de lo improbable (1), un error con nombre y números
    (2), las reglas que dependen de los datos, dentro de la ruta (3), que la cifra viaje con su
    muestra y su método (4) y que todo 422 salga igual, en el cuerpo y en /docs (5).
  · La respuesta, en el cierre: no alcanzan; el mínimo al 95 % es 20 y al 90 % es 10. El servicio
    responde 422 con la regla, el motivo y los números.

  Quedan en el material: la figura interactiva de los saltos y el código que la arma (§2), el
  emparejamiento situación-política (§2), la traza del orden de validadores (§3), el guion de los
  huecos y demo_equivalencia.py (§4), la lista de rendimientos de 4 y 5 días (§4), el componente
  DosFormatos (§6) y los enlaces para practicar (§8).
-->

## ¿Dieciséis rendimientos alcanzan para un VaR al 95 %? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 7, §1"}

La semana pasada, `trm-api` calculó el VaR de noviembre al 99 % con 16 rendimientos: respondió 200 y un número, con la misma cara de seguridad que con cinco años de datos.

???
Pedir una respuesta rápida: sí, no, depende. Anotar los votos en el tablero; el cierre vuelve a ellos. Preguntar también: «si no alcanzan, ¿qué debería responder el servicio?». Hay una segunda trampa que viene del capítulo 4: un dato que pasa todas las reglas y está mal.

Transición: empecemos por ese dato.

# Lo imposible y lo improbable {seccion=rango}

> Un dato puede pasar todas las reglas y estar mal. ¿Con qué se le descubre?

???
Unos 18 minutos.

Transición: el caso que el capítulo 4 dejó pendiente.

## Un «3.235» escrito sin coma llega como TRM: ¿qué responde `GET /trm`? {.pregunta tipo=E2 fuente="Capítulo 7, §2"}

El validador del capítulo 4 lee «3.235,59». Aquí no hay coma: entra el número 3,235.

::: respuesta
**Responde 200.** 3,235 es positivo, finito y mayor que cero: pasa todas las reglas de `ObservacionTRM`.
:::

???
Dejar que escriban la respuesta antes de revelar. Muchos esperan un 422. La pregunta de fondo: ¿qué regla podría decir que 3,235 está mal?

Transición: hay una ruta nueva que sí lo ve.

## La revisión ve el error, y lo ve dos veces {fuente="Capítulo 7, §2: salida de demo_revision.py"}

```text demo_revision.py, salida
La historia completa: {'n_observaciones': 8401, 'umbral': 0.1,
                       'sospechosas': [], 'huecos': []}
GET /trm: 200
  3237.83 (2026-11-07) ->   3.235 (2026-11-10): log-rendimiento -6.9086
    3.235 (2026-11-10) -> 3297.07 (2026-11-11): log-rendimiento 6.9268
```

Un dato malo en medio de una serie produce **dos** rendimientos absurdos: el de entrada y el de salida.

???
La salida se partió en dos líneas la primera. La ruta es /trm/revision y el guion está en la sección 2: mete el 3.235 en la fila del 10 de noviembre. Sobre la historia completa no marca nada. La regla compara cada observación con la anterior, no con un límite fijo.

Transición: de ahí salen dos clases de rango.

## El rango lógico no necesita datos; el estadístico necesita una referencia {fuente="Capítulo 7, §2"}

::: tarjetas {columnas=2}
### Rango lógico
Lo **imposible**: una TRM de cero o negativa, un nivel de confianza de 1,2.

Se escribe con `Field(gt=0)` o `Field(lt=1)`, y lo que lo viola se rechaza siempre.

### Rango estadístico
Lo **improbable** frente a una referencia: 3,235 no es imposible en abstracto; lo es porque ayer fue 3 237,83.

La regla vale lo que valga esa referencia.
:::

???
Pedir un ejemplo de cada clase tomado del proyecto de cada quien. Esa distinción es la que califica el trabajo autónomo.

Transición: ¿cuál es la referencia de trm-api?

## En 35 años, ningún log-rendimiento de la TRM llegó a 0,06 {.plena fuente="Capítulo 7, §2: datos_figura.py; Superintendencia Financiera de Colombia (2017), conjunto 32sa-8pi3; consulta 2026-12-08"}

![El mayor salto de cada mes, 1991–2026, con el umbral de la revisión](recursos/m7/saltos.json){alto=470}

???
Son 8401 observaciones, de diciembre de 1991 a diciembre de 2026, guardadas sin cambios en tests/datos/trm_historia.json. Cada barra es el mayor valor absoluto del log-rendimiento de un mes. El umbral es 0,10, un número redondo por encima del máximo: no marca nada de la historia. En la historia hay 32 log-rendimientos de más de 0,03 y 5 de más de 0,05, en valor absoluto. El 3.235 no cabe en la gráfica.

Transición: ¿cuánto se sale?

## El «3.235» da un log-rendimiento de −6,91; el mayor de la historia fue 0,0593 {.dato cifra="−6,91" fuente="Capítulo 7, §2: medido sobre la historia de la TRM"}

En valor absoluto, es más de 100 veces el mayor log-rendimiento de 35 años, el del 10 de marzo de 2020.

???
Se compara el valor absoluto de los log-rendimientos, no la variación porcentual simple. El umbral queda escrito en servicio.py con su referencia al lado: UMBRAL_SALTO = 0.10, con las fechas de la muestra y la del mayor salto. Un umbral sin referencia no se puede defender.

Transición: detectar no es lo mismo que rechazar.

## Tirar los días grandes al recoger hace que el riesgo parezca menor {fuente="Capítulo 7, §2: salida de demo_sesgo.py, enero a noviembre de 2026"}

| Se conservan | Rendimientos | VaR al 95 % (COP) |
|---|---|---|
| Todos | 213 | 5 787 846,92 |
| \|r\| ≤ 2 % | 207 | 5 459 391,35 |
| \|r\| ≤ 1,5 % | 197 | 4 457 136,09 |
| \|r\| ≤ 1 % | 168 | 3 469 667,17 |

> Al tirar los de más del 1 %, que son días reales de 2026, el VaR cae un 40 %.

???
Antes de mostrar la tabla se puede preguntar si el VaR sube o baja. Es la exportación de 120 000 USD. El VaR mide la cola, y la cola son los días grandes. Por eso /trm/revision marca y no rechaza: al recoger no se sabe si lo raro es un error o un día raro de verdad.

Transición: la regla de la sección, en una frase.

## Lo improbable se marca; lo imposible y lo incalculable se rechazan {.idea icono=fa-filter}

Un `nivel` de 1,2, o un VaR que no tiene datos para calcularse, no deben responder con un número.

???
/trm/revision devuelve las sospechosas y los huecos sin rechazar nada. Las rutas que sirven un cálculo, en cambio, sí dicen que no. Si datos.gov.co no responde, es un 502, no un 422.

Transición: rechazar bien es explicar. Eso empieza en el validador.

# Explicar el rechazo {seccion=validadores}

> «Value error» no le dice nada a quien consume la API. ¿Qué debería decirle?

???
Unos 18 minutos.

Transición: hay tres formas de lanzar un error.

## Para una regla del dominio, el error lleva nombre propio {fuente="Pydantic (s. f.-e), «Raising validation errors»"}

| Se lanza | Cómo sale |
|---|---|
| `ValueError` | La más común: tipo `value_error` y prefijo «Value error, » |
| `AssertionError` | Con `assert`, que Python salta si corre con `-O` |
| `PydanticCustomError` | Más larga de escribir, más flexible: el tipo es suyo |

???
El ValueError se usó en el capítulo 4. Para una regla del dominio conviene la tercera porque le pone nombre al error, y ese nombre lo puede leer un programa. Si alguien usa assert para validar, recordar el -O.

Transición: así se escribe la regla del VaR.

## `Metodo` se niega si ningún rendimiento queda en la cola {fuente="Capítulo 7, §3: src/modelos.py de trm-api en cap-07"}

```python src/modelos.py {resaltar=5-8}
class Metodo(BaseModel):
    …
    @model_validator(mode="after")
    def cola_con_datos(self) -> "Metodo":
        minimo = math.ceil(round(1 / (1 - self.nivel), 9))
        if self.n_rendimientos < minimo:
            raise PydanticCustomError(
                "pocas_observaciones",
                …
                {"n": self.n_rendimientos, "nivel": f"{self.nivel:.0%}",
                 "cola": f"{1 - self.nivel:.0%}", "minimo": minimo},
            )
        return self
```

???
Recortado: faltan la docstring, los campos nombre, nivel y n_rendimientos, y el comentario; la línea del mensaje se quitó y quedó marcada con «…» (el mensaje armado se ve en la diapositiva siguiente), así que no copiar desde aquí. PydanticCustomError recibe tres cosas: el tipo, la plantilla y el contexto.

Transición: ¿qué recibe el cliente?

## El cliente recibe la regla, el motivo y los números {fuente="Pydantic (s. f.-b), introducción, tabla de ErrorDetails; capítulo 7, §3: demo_error_propio.py"}

```text demo_error_propio.py, salida
type: pocas_observaciones
msg:  con 16 rendimientos ninguno queda en la cola del 5%: un VaR al 95%
      necesita al menos 20
ctx:  {'n': 16, 'nivel': '95%', 'cola': '5%', 'minimo': 20}
```

- `type`: un identificador para programas
- `msg`: el mensaje ya armado, para personas
- `ctx`: los valores para armarlo; además vienen `loc`, `input` y `url`

???
La línea de msg se partió. Aquí ya está la respuesta corta a la pregunta de hoy: 16 rendimientos, mínimo 20. Falta saber cómo llega esto a quien consume la API.

Transición: cuidado con la plantilla.

## El mensaje es "cola del {cola:.0%}" y ctx {"cola": 0.05}. ¿Qué sale en `msg`? {.pregunta tipo=E2}

- cola del 5%, con el formato aplicado
- cola del 0.05, sin el formato aplicado
- cola del {cola:.0%}, tal cual se escribió
- Un KeyError, porque la clave cola:.0% no existe

::: respuesta
**cola del {cola:.0%}, tal cual se escribió.** La plantilla solo sustituye `{nombre}`: las cifras se formatean antes de ponerlas en el contexto.
:::

???
Es la pregunta de la síntesis. Por eso Metodo pone en el contexto «5%» y «95%» ya formateados. Es la trampa que más se ve al escribir el primer error propio.

Transición: un campo puede tener varios validadores; ¿en qué orden corren?

## Los before corren de derecha a izquierda; los after, al revés {columnas=3:2 fuente="Pydantic (s. f.-e), «Ordering of validators»"}

```python demo_orden.py {resaltar=3-6}
class Prueba(BaseModel):
    valor: Annotated[float,
        BeforeValidator(avisa("before 1")),
        BeforeValidator(avisa("before 2")),
        AfterValidator(avisa("after 1")),
        AfterValidator(avisa("after 2"))]

    @field_validator("valor", mode="after")
    @classmethod
    def decorado(cls, v):
        print("corre el decorado (after) con", repr(v))
        return v

Prueba(valor="3235.59")
```

|||

Antes de ver la salida, diga el orden.

::: revelar
```text Salida
corre before 2 con '3235.59'
corre before 1 con '3235.59'
corre after 1 con 3235.59
corre after 2 con 3235.59
corre el decorado (after) con 3235.59
```
:::

???
Faltan los imports y la función avisa, que imprime nombre y valor. Entre los before y los after está la conversión a float de Pydantic: los before reciben texto y los after, número. El decorado se agrega al final, después de lo que el campo ya tenía. La traza está como ejercicio en la sección 3.

Transición: un validador mal escrito no siempre da 422.

## Hay tres caminos de una petición mala al 500 {fuente="Capítulo 7, §3: salida de demo_500.py"}

| Camino al 500 | Por qué |
|---|---|
| Un `TypeError` en un before | Se supone que llega texto y llega un 4: es un error del programa |
| Un NaN en el cuerpo | `json` de Python lo acepta; la respuesta por defecto no puede escribirlo |
| Un manejador que devuelve `exc.errors()` tal cual | El `ctx` de un `ValueError` trae la excepción, que no es JSON |

> En un validador, lo que no es un error de validación sigue de largo.

???
Un before debe revisar el tipo de lo que recibe, como numero_colombiano con isinstance. El estándar de JSON no admite NaN ni infinito (Bray, 2017, §6), pero el módulo json de Python los acepta por defecto. El ejemplo de la documentación de FastAPI pasa los errores por jsonable_encoder. Con un ValueError y el manejador por defecto sale 422 sin problema.

Transición: además de validadores, los tipos ya dicen mucho.

## Tres anotaciones dicen la regla una vez y la publican en `/docs` {fuente="Pydantic (s. f.-d), «Using the annotated pattern»; Python Software Foundation (s. f.-b), typing.Literal"}

::: tarjetas {columnas=3}
### `Literal`
`Literal["historico"]`: el campo vale exactamente eso. En el esquema queda como `const`.

### Un tipo con nombre
`Nivel = Annotated[float, Field(gt=0.5, lt=1, …)]` valida la consulta y el campo de `Metodo`.

### `description`
Solo cambia el esquema JSON, y del esquema llega a `/docs`.
:::

???
El día que el servicio calcule un VaR paramétrico, Literal pasa a tener dos valores y el esquema lo publica. Con Nivel, la regla no puede quedar distinta en los dos sitios. La salida de demo_tipos.py muestra que el límite y la descripción llegaron al parámetro de la consulta sin escribirlos dos veces.

Transición: una trampa de los patrones de texto.

## Por defecto, `\d` deja pasar dígitos arábigo-índicos {columnas=3:2 fuente="The Rust Project Developers y Gallant (s. f.), «Perl character classes (Unicode friendly)»; Pydantic (s. f.-a), regex_engine"}

```python demo_regex.py {resaltar=2,6}
class ConD(BaseModel):
    codigo: Annotated[str, Field(pattern=r"^\d{6}$")]


class ConClase(BaseModel):
    codigo: Annotated[str, Field(pattern=r"^[0-9]{6}$")]
```

|||

```text Salida
'١١٠١١١' con ConD: pasa
'١١٠١١١' con ConClase:
   string_pattern_mismatch
```

Si la regla es «seis dígitos del 0 al 9», escriba `[0-9]`.

???
Pydantic valida los patrones, por defecto, con el motor rust-regex (Pydantic, s. f.-a, regex_engine), y en él \d reconoce cualquier dígito decimal de Unicode. Hasta int() convierte el texto. Se quitaron las dos líneas de '110111', que pasa con ambos, y el bucle.

Transición: hay reglas que ningún tipo puede escribir, porque dependen de los datos.

# Las reglas que dependen de los datos {seccion=reglas}

> La petición está bien escrita. ¿Los datos alcanzan para contestarla?

???
Unos 21 minutos: aquí se contesta la pregunta del principio.

Transición: primero, predecir con noviembre.

## Noviembre tiene 17 observaciones. ¿Qué responde `cap-07` al 95 % y al 90 %? {.pregunta tipo=E2 fuente="Capítulo 7, §4: demo_reglas.py"}

- 200 al 95 % y 200 al 90 %, con dos VaR distintos entre sí
- 422 al 95 % y 200 al 90 %: al 90 bastan 10
- 422 al 95 % y 422 al 90 %: noviembre es una muestra corta
- 200 al 95 % y 422 al 90 %: un nivel menor pide más datos

::: respuesta
**422 al 95 % y 200 al 90 %: al 90 bastan 10.** 17 observaciones dan 16 rendimientos, y al 95 % hacen falta 20.
:::

???
En cap-06, el VaR de noviembre al 95 % respondía 200 con 5 229 287,13 pesos. Hacer votar antes de revelar y relacionar con los votos del principio. El 95 % ya se conoce por el mensaje de Metodo; el 90 % hay que calcularlo.

Transición: la cuenta general.

## `trm-api` exige al menos un rendimiento en la cola: \(n \ge 1/(1-\alpha)\) {fuente="Capítulo 7, §4"}

$$ n\,(1-\alpha) \ge 1 \quad\Longleftrightarrow\quad n \ge \frac{1}{1-\alpha} $$

| Nivel \(\alpha\) | 90 % | 95 % | 99 % |
|---|---|---|---|
| Mínimo de rendimientos | 10 | 20 | 100 |

> Es el mínimo que adopta el capítulo para `trm-api`; no es una garantía.

???
Es un criterio: pide que n(1 − α) llegue a 1. En el código, el techo se toma después de redondear: en punto flotante, 1/(1 − 0,9) da 10.000000000000002 y sin round(…, 9) se exigirían 11.

Transición: la salida del guion.

## Al 95 %, el servicio se niega; al 90 %, responde {fuente="Capítulo 7, §4: salida de demo_reglas.py"}

```text Noviembre, exportación de 120 000 USD
Noviembre al 95%: 422
   [{'campo': 'metodo', 'valor': {'nivel': 0.95, 'n_rendimientos': 16},
     'regla': 'pocas_observaciones',
     'motivo': 'con 16 rendimientos ninguno queda en la cola del 5%:
                un VaR al 95% necesita al menos 20',
     'contexto': {'n': 16, 'nivel': '95%', 'cola': '5%', 'minimo': 20}}]
Noviembre al 90%: 200
   {'metodo': {'nombre': 'historico', 'nivel': 0.9, 'n_rendimientos': 16},
    'var_cop': 1386704.03}
```

???
Las líneas se partieron. Notar que el rechazo es un objeto que se puede programar: campo, regla y contexto. Falta la otra regla del puente del capítulo 6, la de los huecos.

Transición: si falta una observación en medio.

## Si dos vigencias no se tocan, `Muestra` rechaza la serie {fuente="Capítulo 7, §4: src/modelos.py de trm-api en cap-07"}

```python src/modelos.py {resaltar=3,5-6}
    @model_validator(mode="after")
    def sin_huecos(self) -> "Muestra":
        if self.huecos:
            h = self.huecos[0]
            raise PydanticCustomError(
                "hueco_en_la_serie",
                …
                {"vence": h.vence.isoformat(), "sigue": h.sigue.isoformat(),
                 "huecos": len(self.huecos)},
            )
        return self
```

???
La línea del mensaje se quitó: dice «faltan observaciones entre la que vence el {vence} y la que empieza el {sigue}: el rendimiento que las une no cubre los días que el resto». Cada observación rige desde su desde hasta su hasta, y la siguiente empieza al día siguiente. Si no se tocan, faltan observaciones y el rendimiento que las une cubre días que nadie vio. Quitando la fila del 10 de noviembre llegan dos rechazos a la vez: el hueco entre el 9 y el 11, y 15 rendimientos que no alcanzan para el 95 %.

Transición: ¿y por qué no contar días entre observaciones?

## Contar más de cinco días entre observaciones deja el hueco sin ver {columnas=1:1 .arriba fuente="Capítulo 7, §4: demo_equivalencia.py, noviembre sin la fila del 10"}

```python Versión A (trm-api)
def huecos(o):
    return [(a, b) for a, b in zip(o, o[1:])
            if (b.desde - a.hasta).days != 1]
```

::: revelar
**Lo encuentra:** la vigencia vence el 9 y la siguiente empieza el 11.
:::

|||

```python Versión B
def huecos(o):
    return [(a, b) for a, b in zip(o, o[1:])
            if (b.desde - a.desde).days > 5]
```

::: revelar
**No lo ve:** del 7 al 11 hay cuatro días, lo que dura un puente festivo normal.
:::

???
Preguntar cuál encuentra el hueco antes de revelar. La observación del sábado 7 rige hasta el lunes 9 y la siguiente empieza el miércoles 11: falta el martes 10. B solo mira cuántos días hay entre dos fechas desde.

Transición: estas reglas no se pueden comprobar al recibir la petición.

## Dentro de la ruta, el `ValidationError` se relanza como 422 {fuente="Ramírez (s. f.-c), «Override request validation exceptions»; capítulo 7, §4: salida de demo_relanzar.py"}

```python src/routers/exposiciones.py {resaltar=8-9}
    try:
        calculo = _Calculo.model_validate({
            "muestra": {
                …
            },
            "metodo": {"nivel": nivel,
                       "n_rendimientos": max(len(observaciones) - 1, 0)},
        })
    except ValidationError as e:
        raise RequestValidationError(e.errors(include_url=False))
```

| | Sin relanzar | Relanzado |
|---|---|---|
| `demo_relanzar.py` responde | 500 | 422 `pocas_observaciones` |

???
Recortado: los datos de muestra están en la sección 4. _Calculo agrupa muestra y método para que lleguen los dos errores juntos. FastAPI tiene manejador para RequestValidationError; un ValidationError que se escapa de la ruta es una excepción cualquiera. Para una regla sin modelo, como el rango de una sola observación en /trm/rendimientos, está servicio.rechazar.

Transición: busquen el error en esta otra versión.

## Con noviembre al 95 % no llega un 422. ¿Qué línea causa el fallo? {.pregunta tipo=E3}

```python
def var_historico(exposicion_id: int,
                  rango: Annotated[RangoFechas, Query()],
                  nivel: Annotated[Nivel, Query()] = 0.95) -> RespuestaVaR:
    exposicion = _buscar(exposicion_id)
    serie = servicio.serie_o_502(rango.desde, rango.hasta)
    n = len(serie) - 1
    if n < math.ceil(round(1 / (1 - nivel), 9)):
        raise ValueError(f"con {n} rendimientos no alcanza")
    ...
```

::: respuesta
**La del `raise ValueError(…)`.** En el cuerpo de la ruta, un `ValueError` no es un error de validación: sale como 500. La cuenta está bien.
:::

???
Solo dentro de un validador de Pydantic un ValueError se vuelve error de validación. Dos arreglos: lanzar la regla desde un modelo y relanzar su ValidationError, o llamar a servicio.rechazar.

Transición: queda un detalle del capítulo 6 sobre la palabra «diario». Apliquémoslo a un informe.

## Un comité lee «VaR diario al 95 %: 5,79 millones». ¿Qué le diría? {.pregunta tipo=E8 fuente="Capítulo 7, §4: medido con los datos de trm-api"}

- Nada: un rendimiento entre observaciones es un rendimiento diario
- Que el horizonte no es un día: 50 de 213 rendimientos cubren de 2 a 5
- Que hay que quitar los rendimientos de fin de semana para que sea diario
- Que el VaR con 213 rendimientos es diario y con 16 no lo es

::: respuesta
**Que el horizonte no es un día: 50 de 213 rendimientos cubren de 2 a 5.** La cifra es la de «una observación a la siguiente».
:::

???
Pedir la respuesta antes de revelar; la tabla de la diapositiva siguiente muestra la cuenta. Casi una cuarta parte de los rendimientos cubre más de un día. Corregirlo exige un supuesto sobre cómo escala el riesgo con el tiempo, que hay que declarar si se hace.

Transición: la cuenta, días por rendimiento.

## No todos los rendimientos cubren un día, y la respuesta lo dice {columnas=2:3 fuente="J.P. Morgan y Reuters (1996), p. 6; capítulo 7, §4: demo_horizonte.py"}

| Días que cubre | Rendimientos |
|---|---|
| 1 | 163 |
| 2 | 2 |
| 3 | 28 |
| 4 | 19 |
| 5 | 1 |

|||

- El VaR se define sobre un horizonte fijado de antemano
- `Muestra` lo cuenta en `dias_por_rendimiento`
- `trm-api` no lo corrige: llevar cada rendimiento a un día exige un supuesto que el curso no ha presentado

???
Son los 213 rendimientos de enero a noviembre. Los de cuatro días casi siempre empiezan un sábado antes de un lunes festivo; el de cinco va del jueves 2 al lunes 6 de abril. Es honestidad estadística: si no se corrige, se declara.

Transición: la cifra necesita viajar acompañada.

# La cifra viaja con su muestra {seccion=anidada}

> Un VaR plano no dice con qué se calculó. ¿Cómo se lee?

???
Unos 7 minutos.

Transición: el modelo de la respuesta.

## La respuesta se organiza por lo que significa cada parte {fuente="Ramírez (s. f.-b), «Nested Models»; capítulo 7, §5: demo_anidada.py"}

```python src/modelos.py {resaltar=3-6,9}
class RespuestaVaR(BaseModel):
    …
    exposicion: Exposicion
    muestra: Muestra
    metodo: Metodo
    trm_cierre: ObservacionTRM = Field(
        …
    )
    var_cop: float = Field(
        …
    )
```

> Con enero a noviembre, `var_cop` es 5 787 846,92: el mismo VaR del capítulo 6, con todo lo que hace falta para leerlo.

???
Se quitaron la docstring y las dos descripciones. Exposicion es la del capítulo 6, ObservacionTRM la del 4, y Muestra y Metodo las de hoy. En cap-06 todo salía al mismo nivel. La respuesta completa está impresa en la sección 5: muestra de 214 observaciones y 213 rendimientos, nivel 0,95.

Transición: el anidamiento también ordena los errores.

## El `loc` de un error es el camino desde la raíz {.plena fuente="Pydantic (s. f.-b), introducción; capítulo 7, §5: demo_anidada.py"}

![RespuestaVaR y sus modelos anidados, con el loc de un error](recursos/m7/anidada-1.svg){alto=460}

???
Se dañó el sigue del primer hueco con el texto «el martes». El loc es ('muestra', 'huecos', 0, 'sigue') y el tipo date_from_datetime_parsing. Si falla un hijo, no hay padre a medias: RespuestaVaR no se construye. El componente interactivo ArbolRespuesta está en el material.

Transición: ¿y si el que se equivoca es el servidor?

## La ruta devuelve un `Metodo` sin `n_rendimientos`. ¿Qué código recibe el cliente? {.pregunta etiqueta="Pregunta para la clase" fuente="Ramírez (s. f.-d), «Validate the returned data»"}

::: respuesta
**Un 500, no un 422.** La culpa no es del cliente: el código de la aplicación está roto. El `loc` empieza por `response`.
:::

???
Es demo_respuesta_invalida.py: el tipo de retorno valida lo que la ruta devuelve y FastAPI responde con error del servidor en lugar de entregar datos incorrectos. La salida del error es (('response', 'n_rendimientos'), 'missing').

Transición: volvamos a los errores del cliente y démosles una sola forma.

# Un solo 422 {seccion=rechazos}

> Dos clientes, dos formatos de error. ¿Cuál de los dos lee el suyo?

???
Unos 17 minutos.

Transición: primero, qué significa el código.

## 422: la petición se entiende, pero no se puede procesar {fuente="Fielding et al. (2022), §15.5.21"}

- El tipo de contenido se entiende y la sintaxis es correcta
- Un `nivel` de 1,2 está bien escrito y no tiene sentido
- Noviembre está bien escrito y no alcanza para el 95 %

> El cuerpo por defecto usa nombres de Pydantic y un NaN lo tumba.

???
Hoy se llama Unprocessable Content; viene de WebDAV (Dusseault, 2007, §11.2), donde era Unprocessable Entity. El RFC lo define sobre el contenido; FastAPI lo usa también para la consulta y trm-api sigue esa convención. La anatomía del detail se vio en el capítulo 4.

Transición: se cambia con un manejador.

## Un manejador propio da a todo 422 el mismo cuerpo {fuente="Ramírez (s. f.-c), «Override request validation exceptions»"}

```python src/app.py {resaltar=1,13-14}
@app.exception_handler(RequestValidationError)
async def rechazo_explicado(request: Request,
        exc: RequestValidationError) -> JSONResponse:
    rechazos = [
        Rechazo(
            campo=".".join(str(parte) for parte in e["loc"]),
            valor=_a_json(e.get("input")),
            …
        )
        for e in exc.errors()
    ]
    …
    return JSONResponse(status_code=422,
        content=Rechazos(rechazos=rechazos).model_dump(mode="json"))
```

???
Recortado: faltan la docstring, regla=e["type"], motivo=e["msg"], el contexto, que deja fuera la excepción, y la línea de la bitácora. El manejador no inventa nada: renombra lo que Pydantic ya trae. _a_json escribe NaN e infinito como texto. Como las reglas de la sección 4 pasan por aquí, todos los 422 salen iguales. No copiar desde la diapositiva.

Transición: antes y después, lado a lado.

## La información es la misma; cambian los nombres y el NaN ya no tumba el servicio {fuente="Capítulo 7, §6: demo_rechazos.py y tests/test_validacion.py"}

| | Por defecto | Con `rechazo_explicado` |
|---|---|---|
| La lista | `detail` | `rechazos` |
| Dónde | `"loc": ["body", "monto_usd"]` | `"campo": "body.monto_usd"` |
| Qué llegó | `"input": 0` | `"valor": 0` |
| Qué regla | `"type": "greater_than"` | `"regla": "greater_than"` |
| Por qué | `"msg": …` | `"motivo": …` |
| Con qué datos | `"ctx": {"gt": 0.0}` | `"contexto": {"gt": 0.0}` |
| Un NaN en el cuerpo | 500 | 422, con `"valor": "nan"` |

???
Es POST /exposiciones con monto_usd igual a cero. El componente DosFormatos del material permite compararlos.

Transición: sigamos una petición de principio a fin.

## De la consulta al 422 propio hay dos validaciones

::: flujo
1. **La petición** — `desde`, `hasta` y `nivel` con `RangoFechas` y `Nivel`
2. **La ruta** — Busca la exposición y pide la serie
3. **Los datos** — `_Calculo` valida y `Metodo` rechaza: faltan datos
4. **Se relanza** — El `ValidationError` sale como error de la petición
5. **El manejador** — Arma `Rechazos`, escribe en la bitácora y responde 422
:::

???
Es el ejercicio de ordenar pasos de la sección 6; se puede pedir el orden antes de proyectar. El tipo del paso 3 es pocas_observaciones y el del paso 4, RequestValidationError. Primero se valida lo que llega; las reglas que dependen de los datos solo corren cuando la ruta ya tiene la serie.

Transición: falta que la documentación diga lo mismo.

## Con el manejador, pero sin `responses=`, ¿qué publica `/docs` para el 422? {.pregunta tipo=E2}

- Rechazos, porque FastAPI lee el manejador registrado
- Nada: el 422 desaparece del esquema
- HTTPValidationError, el cuerpo por defecto
- Un error al generar el esquema de la API

::: respuesta
**HTTPValidationError, el cuerpo por defecto.** FastAPI no lee el cuerpo del manejador: el manejador y `responses=RECHAZOS` van juntos.
:::

???
El caso inverso también miente: el router declara Rechazos, pero sin manejador sale detail. tests/test_contrato.py de cap-07 comprueba que las rutas con parámetros publican Rechazos en el 422 (Ramírez, s. f.-a, «Additional Response with model»).

Transición: cada rechazo deja además una huella.

## La bitácora dice qué reglas rechazan más {columnas=1:1 fuente="Nottingham et al. (2023), §1 y §3; capítulo 7, §6: demo_rechazos.py"}

```text trm_api.rechazos
bitácora | POST /exposiciones:
  2 rechazo(s)
  ['greater_than',
   'string_too_short']
```

- Peticiones rechazadas y reglas que rechazan no son la misma cuenta
- Si `pocas_observaciones` sale a diario, el nivel por defecto pide más datos de los que hay

|||

### Problem Details (RFC 9457)

- `application/problem+json`: `type`, `status`, `title`, `detail`, `instance`
- Cada tipo de problema agrega los suyos: el ejemplo del RFC agrega `errors`, parecido a `Rechazos`
- `trm-api` no lo adopta completo; con terceros que no controla, conviene

???
La línea de la bitácora se partió. Adoptar el estándar cambiaría también el Error {detail} del 404, el 409 y el 502 del capítulo 6. Si pocas_observaciones aparece todos los días, no es que los clientes se equivoquen.

Transición: ¿sabrían actuar ante un rechazo?

## Llegan `hueco_en_la_serie` y `pocas_observaciones` (15 rendimientos al 95 %). ¿Qué hace? {.pregunta tipo=E7 fuente="Capítulo 7, §6"}

- Esperar a que llegue la fila del 10 y repetir la misma consulta
- Bajar el nivel al 90 %, porque así desaparecen los dos rechazos
- Resolver el hueco y, además, ampliar el rango o bajar el nivel
- Reportar un error del servidor, porque un 422 no depende del cliente

::: respuesta
**Resolver el hueco y, además, ampliar el rango o bajar el nivel.** Son reglas independientes: aun con la fila del 10, noviembre tiene 16 rendimientos, y el hueco no depende del nivel.
:::

???
El cuerpo completo está en la sección 6: hueco entre el 9 y el 11 de noviembre, y n = 15 con mínimo 20.

Transición: ahora, ustedes.

# Práctica y cierre {seccion=autonomo}

> ¿Su API sabe decir que no, y por qué?

???
Unos 9 minutos, más la práctica de la sesión.

Transición: el reto de hoy, en trm-api.

## El reto: las dos reglas del VaR y el 422 propio

::: flujo
1. **Modelos** — `Nivel`, `Metodo` y `Muestra`, con `PydanticCustomError`
2. **La ruta** — Devuelve `RespuestaVaR` y relanza lo que no pasa
3. **El 422** — Manejador propio y `Rechazos` en `responses=`
4. **Pruebas** — Una por regla, el NaN y el 422 en `/openapi.json`
:::

**Entregas:** el enlace a su copia de `trm-api`, con un commit por paso.

???
Se parte de cap-06 y se actualizan las pruebas de ese capítulo que cambian. Cómo saber que está bien: noviembre al 95 % da 422 con contexto n = 16 y mínimo 20; al 90 %, var_cop 1386704.03; enero a noviembre, 5787846.92; sin la fila del 10, dos rechazos; un NaN da 422; y python -m pytest pasa con el Wi-Fi apagado.

Transición: y en el proyecto propio.

## El trabajo autónomo lleva lo mismo a su proyecto {fuente="Capítulo 7, §7: adaptada de la rúbrica de la versión anterior del capítulo"}

| Criterio | % | Para lograrlo |
|---|---|---|
| Rangos lógicos | 20 | Cada campo con su límite, o el README dice por qué no |
| Rango estadístico | 20 | Referencia reproducible y política (marcar o rechazar) justificada |
| Descripciones | 15 | Todos los campos con `description`, visible en `/docs` |
| El 422 propio | 20 | Un solo cuerpo, sin 500 con NaN, publicado en `/docs` |
| Pruebas | 25 | Sin red: una por regla y una del contrato |

???
Además, al menos una regla con PydanticCustomError. Alimenta el criterio C4 del Taller del Corte II, que ya evalúa los capítulos 6 y 7: no se califica dos veces. Condición de entrada: trabajo propio; si coincide con trm-api o con el de otra persona, o usa IA sin declarar, no entra a calificación. La fecha la fija el docente en la plataforma. El docente puede pedir que expliquen de dónde sale cada umbral.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre fuente="Capítulo 7, §4 y §8"}

- **No alcanzan:** 16 rendimientos no bastan al 95 %, que pide 20; al 90 % bastan 10
- El servicio se niega con un 422 que trae la regla, el motivo y los números
- Lo improbable se marca, no se rechaza; al servir se rechaza lo imposible y lo que no alcanza para calcularse
- La cifra viaja con su muestra y su método
- El manejador y `responses=` van juntos

???
Volver a los votos del principio. Un 200 con 16 rendimientos tenía la misma cara que uno con cinco años de datos; ahora el servicio sabe negarse y decir por qué. Puente al capítulo 8: el umbral 0,10 y el nivel 0,95 quedaron escritos en el código; la semana siguiente pasan a una configuración que se lee al arrancar, y la fuente de la TRM se inyecta con Depends.
