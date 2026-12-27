---
modulo: ../../8_Python_para_APIS_IA_DI_Configuracion.html
agenda: si
duracion: 90
---

<!--
  Semana 8 · Inyección de dependencias y configuración. Hecha el 2026-12-21 sobre el capítulo
  reescrito (trm-api en la etiqueta cap-08). 90 minutos de exposición; el resto de la sesión de
  4 horas es la práctica (.env, una dependencia común) y el reto de la sección 6.

  El arco:
  · La pregunta: el comité de riesgo pide el VaR al 99 %. ¿Cuánto cuesta cambiar ese 0,95?
    (el gancho del capítulo, en usted).
  · Lo que hace falta: sacar del código lo que cambia entre despliegues (2), que las rutas reciban
    lo que necesitan en vez de buscarlo (3), saber qué se reutiliza y cuándo se limpia (4), negarse
    a arrancar con una configuración inválida (5) y sustituir las dependencias en las pruebas (6).
    El trabajo autónomo (7) cierra.
  · La respuesta, en el cierre: con trm-api en cap-08 basta cambiar TRM_NIVEL_VAR y reiniciar; un
    valor inválido no deja arrancar el servicio.

  Quedan en el material: git grep y los guiones completos (§2 a §6), load_dotenv y find_dotenv,
  el alias DATABASE_URL (§2, en las notas del trabajo autónomo), el emparejamiento «cada valor en su
  lugar» (§2), demo_token (§2), FastAPI 0.166 (§5, en notas) y las preguntas de la síntesis que no
  se proyectan.
-->

## El comité de riesgo pide el VaR al 99 %. ¿Cuánto cuesta cambiar ese 0,95? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 8, §1: trm-api en cap-07"}

En `trm-api` `cap-07`, el 0,95 está escrito en la firma de la ruta.

???
Es la apertura del capítulo. Pedir que nombren los pasos para cambiarlo y anotarlos en el tablero: editar el código, hacer commit, pasar las pruebas y volver a desplegar. Lo mismo vale para el umbral de la revisión, los 15 días de `/trm/ultima` y la URL de la fuente. Preguntar además dónde pondrían mañana un token de Socrata. El cierre vuelve a esta lista.

Transición: antes de cambiar nada, veamos dónde están esos valores.

# Lo que cambia entre despliegues {seccion=variables}

> ¿Qué valores de su servicio pueden cambiar sin que cambie el programa?

???
Unos 30 minutos: es la sección más larga. Recoger dos o tres ejemplos de sus proyectos.

Transición: en `trm-api` son fáciles de encontrar.

## En `cap-07` hay cuatro valores escritos dentro del código {fuente="Capítulo 8, §2: git grep sobre trm-api cap-07"}

```text git grep sobre cap-07
src/fuente.py:9:URL_TRM = "https://www.datos.gov.co/resource/32sa-8pi3.json"
src/routers/exposiciones.py:87:    nivel: Annotated[Nivel, Query()] = 0.95,
src/servicio.py:22:DIAS_ATRAS = 15
src/servicio.py:40:UMBRAL_SALTO = 0.10
```

La URL de la fuente, la ventana de 15 días, el umbral de 0,10 y el nivel por defecto de 0,95. Ninguno es un error: cada uno tiene su razón.

???
La salida está recortada: cada línea empezaba con `cap-07:` y la de `DIAS_ATRAS` traía un comentario. Las pruebas no necesitan la misma URL que producción, y el comité puede pedir otro nivel. Eso es lo que tienen en común.

Transición: a eso hay un nombre.

## La configuración es lo que puede variar entre despliegues {fuente="Wiggins (2017), «III. Config»"}

::: definicion Twelve-factor
Todo lo que puede variar entre despliegues de una aplicación. Guardarlo como constantes en el código viola la separación estricta entre configuración y código.
:::

> La prueba de fuego: ¿podría publicar el código hoy mismo sin comprometer ninguna credencial?

???
La metodología twelve-factor propone guardarla en variables de entorno: se cambian entre despliegues sin tocar el código y difícilmente terminan en el repositorio por accidente.

Transición: ¿y si el secreto ya está en el código y «lo quito después»?

## Borrar el token en otro commit no lo saca del historial {fuente="Capítulo 8, §2: demo_historial.py, ejecutado"}

```python demo_historial.py (recorte)
(repo / "config.py").write_text(
    'TOKEN_SOCRATA = "aB3dE5fG7hJ9kL1m"\nNIVEL_VAR = 0.95\n')
git("add", "config.py")
git("commit", "-q", "-m", "configuración del servicio")
(repo / "config.py").write_text('NIVEL_VAR = 0.95\n')  # «borrado» el token
git("commit", "-q", "-am", "quita el token")
```

`git log -S` todavía encuentra los dos commits, y `git show HEAD~1:config.py` devuelve el token.

???
Es un repositorio de juguete y el token es inventado. Quien haya clonado el repositorio tiene esa copia, y un repositorio público la regala. El guion completo, con la función git, está en la sección 2.

Transición: supongan que ya pasó.

## El token ya está en un repositorio público. ¿Qué hay que hacer primero? {.pregunta tipo=E8}

Un compañero subió su `.env` con el token de Socrata y se dio cuenta una hora después.

- Borrar el `.env`, hacer commit y agregarlo al `.gitignore`
- Reescribir el historial con git-filter-repo y forzar el push
- Revocar el token en Socrata y crear uno nuevo
- Volver privado el repositorio para que nadie lo vea

::: respuesta
**Revocar el token en Socrata y crear uno nuevo.** Revocado, ya no sirve, esté donde esté. Borrar lo deja en el historial; reescribirlo no lo saca de los clones ni de los forks.
:::

???
Pedir el voto antes de revelar. Después de rotar, sí: `.gitignore` y, si se quiere, limpiar el historial. Reescribir y forzar el push tampoco basta, según la documentación de GitHub (referencia «Removing sensitive data»): cada persona tiene que borrarlo de su clon. Mientras tanto, `trm-api` sigue funcionando sin token, con un límite de peticiones más bajo.

Transición: la regla que queda.

## Un secreto escrito en el código no se borra con un commit: el historial se lo queda {.idea icono=fa-lock fuente="GitHub (s. f.), «About removing sensitive data from a repository»"}

Primero se revoca o se rota; después se limpia.

???
Es el lema del capítulo, con «secreto» en general. Dejarlo unos segundos.

Transición: entonces, ¿dónde viven los valores?

## Los seis valores que cambian viven en una clase que lee el entorno {fuente="Pydantic (s. f.), «Environment variable names»"}

```python src/config.py (recorte) {resaltar=3,12}
class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="TRM_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )
    url_fuente: HttpUrl = HttpUrl(…)
    token_socrata: SecretStr | None = None
    timeout_s: Annotated[float, Field(gt=0)] = 10.0
    dias_atras: Annotated[int, Field(ge=1)] = 15
    nivel_var: Nivel = 0.95
    umbral_salto: Annotated[float, Field(gt=0)] = 0.10
```

`nivel_var` se lee de `TRM_NIVEL_VAR`.

???
Se quitaron los import, los comentarios y la URL (es la de datos.gov.co). `BaseSettings` es de pydantic-settings: valida como cualquier modelo de Pydantic, pero llena cada campo desde variables de entorno. El prefijo evita choques: `NIVEL_VAR` a secas podría ser de cualquier programa. Los nombres no distinguen mayúsculas de minúsculas. El token es opcional: datos.gov.co corre sobre Socrata, que con token sube el límite de peticiones; `trm-api` lo manda en la cabecera `X-App-Token`.

Transición: en el entorno todo es texto. ¿Qué llega al programa?

## Todo llega como texto; `Settings` lo convierte y esconde el token {fuente="Capítulo 8, §2: demo_settings.py, ejecutado"}

```python demo_settings.py (recorte)
os.environ["TRM_NIVEL_VAR"] = "0.99"
os.environ["trm_dias_atras"] = "30"        # en minúsculas también vale
os.environ["TRM_TOKEN_SOCRATA"] = "aB3dE5fG7hJ9kL1m"
config = Settings(_env_file=None)
print("El token:", repr(config.token_socrata), …)
#> Con variables: 0.99 float | 30 int
#> El token: SecretStr('**********') -> aB3d…
```

`SecretStr` sale como asteriscos al imprimir; solo `get_secret_value()` devuelve el valor.

???
Se quitaron el print de «Con variables» (su salida sí está) y el resto de la línea del token. La conversión es el modo laxo del capítulo 4. Un `print(config)` en una bitácora no filtra el token. Si un valor no sirve, por ejemplo `TRM_TIMEOUT_S=diez` y `TRM_NIVEL_VAR=1.5`, el error junta los dos campos y dice por qué; `nivel_var` es del tipo `Nivel` del capítulo 7, así que cumple la misma regla que el parámetro de la consulta.

Transición: un mismo campo puede llegar por varios caminos.

## Gana el argumento; después el entorno, el `.env` y, al final, el valor por defecto {fuente="Pydantic (s. f.), «Field value priority»"}

::: flujo
1. **Argumento** — lo que se pasa al crear `Settings`
2. **Variable de entorno** — lo que pone la plataforma
3. **Archivo `.env`** — su archivo de desarrollo
4. **Directorio de secretos**
5. **Valor por defecto** — el que está en la clase
:::

???
Sin contar la línea de comandos, que `trm-api` no activa. El orden tiene sentido: la plataforma (Render, capítulo 12) tiene que poder corregir el `.env` sin editarlo, y una prueba necesita un valor exacto. Cada campo se resuelve por separado.

Transición: comprobemos que se entendió, caso por caso.

## ¿Con qué nivel arranca el servicio en cada caso? {.pregunta tipo=E1 fuente="Capítulo 8, §2: traza sobre demo_orden.py"}

| Caso | `.env` | Entorno | Argumento | `nivel_var` |
|---|---|---|---|---|
| 1 | `TRM_NIVEL_VAR=0.99` | — | — | ? |
| 2 | `TRM_NIVEL_VAR=0.99` | `TRM_NIVEL_VAR=0.9` | — | ? |
| 3 | — | `trm_nivel_var=0.9` | — | ? |
| 4 | `TRM_NIVEL_VAR=0.99` | `TRM_NIVEL_VAR=0.9` | `nivel_var=0.97` | ? |
| 5 | `NIVEL_VAR=0.99` | — | — | ? |

::: respuesta
**0.99 · 0.9 · 0.9 · 0.97 · 0.95.** El quinto no lleva el prefijo `TRM_`: no es de este servicio.
:::

???
Que la completen en parejas antes de revelar. «—» quiere decir que esa fuente no dice nada del nivel. En el guion real, `dias_atras` se queda en 20 (del `.env`) aunque el entorno pise el nivel: cada campo va aparte.

Transición: el `.env` lleva el token. ¿Qué se comparte entonces con quien clona?

## `.env` no se versiona; `.env.example`, con todo y sin secretos, sí {columnas=3:2 fuente="Capítulo 8, §2: trm-api cap-08"}

```shell .env.example (recorte)
TRM_URL_FUENTE=https://www.datos.gov.co/resource/32sa-8pi3.json
# TRM_TOKEN_SOCRATA=
TRM_TIMEOUT_S=10
TRM_DIAS_ATRAS=15

TRM_NIVEL_VAR=0.95
TRM_UMBRAL_SALTO=0.10
```

|||

- Se copia a `.env` y se cambia lo que haga falta
- Con sus valores, el servicio arranca igual que con los de por defecto
- El token va **comentado**: `TRM_TOKEN_SOCRATA=` vacío no es «sin token»

???
Se quitaron los comentarios; están en el archivo y en la sección 2. pydantic-settings lee la línea vacía como un texto vacío. `tests/test_config.py` comprueba que la plantilla deja el servicio igual, y es lo que pide el criterio B1 del Taller del Corte II.

Transición: pero su `.env` casi nunca es solo de este servicio.

## Ignorar las claves ajenas deja pasar también las erratas {fuente="Pydantic (s. f.), «Dotenv (.env) support»; capítulo 8, §2: demo_extra.py"}

| Configuración | El `.env` tiene la clave de Gemini | El `.env` dice `TRM_NIVEL_VR=0.99` |
|---|---|---|
| `extra="forbid"` (por defecto) | Error | Error |
| `extra="ignore"` (`trm-api`) | La deja pasar | La deja pasar: arranca con **0,95** |
| `match_prefix` + `extra="forbid"` | Queda fuera | Error: `extra_forbidden` |

> Copie los nombres de `.env.example`; no los escriba de memoria.

???
La clave de Gemini es la que guardó el constructor del capítulo 3. pydantic-settings pasa al modelo todo lo que encuentra en el `.env`, con o sin prefijo. `trm-api` eligió `ignore` y usa la plantilla como defensa; si en su proyecto prefiere que la errata no pase, use `dotenv_filtering="match_prefix"` y quite `extra="ignore"`: con `ignore`, la errata sigue pasando en silencio.

Transición: hay otra forma de perder el `.env` sin ningún aviso.

## Lanzado desde `src/`, el mismo `.env` no se encuentra y el servicio arranca con 0,95 {.dato cifra="0,95" fuente="Pydantic (s. f.), «Dotenv (.env) support»; capítulo 8, §2: demo_directorio.py"}

El `.env` de la raíz dice 0,99. Desde la raíz sale 0.99; desde `src/`, 0.95, sin quejarse.

???
`env_file=".env"` se busca en el directorio de trabajo, el de la terminal desde la que se lanza, y solo ahí: no sube carpetas, salvo que se pida con `env_file_depth`. Por eso el README dice que se lance desde la raíz: `uvicorn app:app --app-dir src`. El syllabus nombra python-dotenv: pydantic-settings lo usa por dentro; `load_dotenv` sirve cuando otra biblioteca lee `os.environ` directamente, y está en la sección 2.

Transición: la configuración ya está fuera del código. ¿Cómo llega a las rutas?

# Inyección de dependencias con Depends {seccion=dependencias}

> ¿Quién debe buscar lo que una ruta necesita: la ruta o el sistema?

???
Unos 17 minutos.

Transición: veamos el problema que tenían las rutas.

## La ruta declara lo que necesita y FastAPI se lo entrega {columnas=1:1 .arriba fuente="Ramírez (s. f.-a), «What is ‘Dependency Injection’»; «Share Annotated dependencies»"}

### En `cap-07`, la ruta buscaba

- La fuente era una variable del módulo, `servicio.fuente`
- Para probar con la muestra, las pruebas la cambiaban a mano

|||

### En `cap-08`, la ruta recibe

- Lo que necesita se declara con `Depends`, dentro de `Annotated`
- Si se repite, se guarda en un alias: `trm-api` tiene cuatro, en `src/dependencias.py`

???
Comparar con un guion de análisis que recoge, limpia, analiza y grafica en una sola función: no hay por dónde meterle otros datos sin editarla. La forma `Annotated` es la de los capítulos 4 a 7.

Transición: la primera dependencia es la configuración.

## La configuración se lee y se valida una vez por proceso {columnas=3:2 fuente="Python Software Foundation (s. f.), @functools.lru_cache; Ramírez (s. f.-e), «Creating the Settings only once with lru_cache»"}

```python src/dependencias.py (la configuración) {resaltar=1,5}
@lru_cache
def get_settings() -> Settings:
    return Settings()

Config = Annotated[Settings, Depends(get_settings)]
```

|||

- Una ruta que escribe `config: Config` recibe un `Settings` sin crearlo
- `@lru_cache` guarda lo que devuelve la función y no vuelve a calcularlo

???
Se quitó la docstring. `lru_cache` guarda lo que devuelve la función; como no recibe argumentos, guarda un solo resultado. La documentación de FastAPI recomienda la combinación porque leer el disco suele ser lento.

Transición: la segunda abre algo que hay que cerrar.

## La fuente se abre antes de la ruta y se cierra en un `finally` {fuente="Ramírez (s. f.-b), «A database dependency with yield»; Kenneth Reitz and contributors (s. f.), «Session Objects»"}

```python src/dependencias.py (la fuente) {resaltar=6,8-9}
def get_fuente(config: Config) -> Iterator[FuenteTRM]:
    sesion = requests.Session()
    token = config.token_socrata.get_secret_value() \
        if config.token_socrata else None
    try:
        yield FuenteDatosGov(url=str(config.url_fuente), token=token,
                             timeout=config.timeout_s, sesion=sesion)
    finally:
        sesion.close()
```

Lo que entrega el `yield` es lo que recibe la ruta; lo que sigue corre después de la respuesta.

???
Se quitaron la docstring y se partió la línea del token con `\`. `get_fuente` tiene su propia dependencia, `config`. La sesión reutiliza la conexión con el servidor. El alias es `Fuente`; hay además `hoy`, que devuelve `date.today()` para que las pruebas puedan fijar el día. El syllabus habla de la conexión a base de datos: es el mismo patrón, y la base llega en el capítulo 9.

Transición: cuatro rutas empiezan igual.

## Una dependencia común deja `/trm` en una línea {fuente="Capítulo 8, §3: trm-api cap-08"}

```python src/dependencias.py y src/routers/trm.py (recorte) {resaltar=5,10}
def serie_del_rango(rango: Annotated[RangoFechas, Query()],
                    fuente: Fuente) -> SerieTRM:
    return serie_o_502(fuente, rango.desde, rango.hasta)

SerieDelRango = Annotated[SerieTRM, Depends(serie_del_rango)]

@router.get("", responses=RECHAZOS)
def trm(serie: SerieDelRango) -> list[ObservacionTRM]:
    """Las observaciones vigentes algún día entre desde y hasta."""
    return list(serie)
```

???
Se quitó la docstring de `serie_del_rango`. `serie_o_502` convierte una falla de la fuente en 502: la culpa no es del cliente. La ruta de revisión recibe además `config` y usa `config.umbral_salto`. En el VaR, el nivel pasa a ser opcional: si no llega, se usa `config.nivel_var`.

Transición: en el VaR el rango aparece dos veces.

## La ruta del VaR declara el rango, y `serie_del_rango` también. ¿Sale dos veces en `/docs`? {.pregunta etiqueta="Pregunta para la clase" fuente="Capítulo 8, §3: demo_parametros.py"}

::: respuesta
**No.** FastAPI junta los parámetros de la ruta y de todas sus dependencias, y publica cada uno una vez: `exposicion_id`, `desde`, `hasta` y `nivel`.
:::

???
El contrato de las cuatro rutas es el mismo de `cap-07`; lo que cambió es por dentro. La ruta declara el rango porque lo necesita cuando la serie viene vacía.

Transición: ¿y en qué orden corre todo esto?

## `get_settings` la piden dos y corre una sola vez {.plena fuente="Capítulo 8, §3: figura 1, a partir de demo_arbol.py"}

![Lo que FastAPI resuelve antes de llamar a la ruta del VaR](recursos/m8/arbol-1.svg){alto=500}

???
Recorrer los números: 1 `get_settings`, porque `get_fuente` la necesita; 2 se abre la sesión; 3 se arma la serie; 4 corre la ruta, que también pidió `config`; 5 sale la respuesta; 6 se cierra la sesión. El componente «ArbolDependencias» del material permite recorrerlo.

Transición: ahora ustedes, con otra ruta.

## Ordene lo que corre en `GET /trm/revision`, hasta que todo termina {.pregunta tipo=E5}

**A** · sale la respuesta 200 hacia el cliente

**B** · `serie_del_rango` pide la serie del rango a la fuente

**C** · `get_fuente` cierra la sesión

**D** · `get_settings` entrega la configuración

**E** · `trm_revision` busca los saltos con `config.umbral_salto`

**F** · `get_fuente` abre la sesión HTTP y entrega la fuente

::: respuesta
**D, F, B, E, A, C.** Una dependencia corre antes que quien la pide; la limpieza, después de la respuesta.
:::

???
Es el ejercicio de ordenar de la sección 3. `config` la piden `get_fuente` y la ruta, pero dentro de la petición se entrega una sola vez.

Transición: «una sola vez»: ¿quién garantiza eso?

# Dos cachés y una limpieza {seccion=caches}

> Hay dos maneras de no repetir una llamada. ¿Son la misma?

???
Unos 10 minutos.

Transición: se confunden con facilidad.

## La caché de la petición y `lru_cache` no son la misma {fuente="Ramírez (s. f.-f), «Using the same dependency multiple times»; capítulo 8, §4: demo_caches.py"}

| | La caché de la petición | `@lru_cache` |
|---|---|---|
| Quién la pone | FastAPI, siempre | Usted, con un decorador de `functools` |
| Cuánto dura | Una petición | Lo que viva el proceso |
| Qué evita | Llamar dos veces a una dependencia que piden dos | Volver a leer y validar la configuración |
| Cómo se salta | `Depends(..., use_cache=False)` | `get_settings.cache_clear()` |

???
Es la figura 2. En el guion: tres peticiones dan `misses=1` y `hits=2`; hubo tres llamadas y no seis por la caché de FastAPI. En la aplicación pequeña, `/con-cache` da `[1, 1]` y con `use_cache=False`, `[3, 4]`. El costo de `lru_cache` es que un cambio en el `.env` no se ve hasta reiniciar.

Transición: prueben a quitar una.

## Sin `@lru_cache`, ¿cuántas veces se construye `Settings`? {.pregunta tipo=E2}

Tres peticiones a la ruta del VaR, que pide la configuración en la ruta y a través de `get_fuente`.

- Seis: dos veces en cada una de las tres peticiones
- Tres: una vez por petición, por la caché de FastAPI
- Una: FastAPI reutiliza la configuración entre peticiones
- Ninguna: sin `lru_cache`, `Depends` no sabe construirla

::: respuesta
**Tres: una vez por petición, por la caché de FastAPI.** La piden la ruta y `get_fuente`. Lo que se pierde es la reutilización entre peticiones.
:::

???
Sin `lru_cache`, el `.env` se vuelve a leer y validar en cada petición.

Transición: y lo que se abrió, ¿cuándo se cierra?

## La sesión se cierra siempre; lo que cambia es si antes o después de responder {fuente="Capítulo 8, §4: demo_limpieza.py con FastAPI 0.165.2"}

| Petición | Qué ocurre, en orden |
|---|---|
| Éxito: 200 | Sale la respuesta y después se cierra la sesión |
| La ruta lanza un 404 | Se cierra la sesión y después sale la respuesta |
| Excepción que nadie atrapa: 500 | Se cierra la sesión y después sale la respuesta |

> En los tres casos se cierra: lo garantiza el `finally`.

???
Con éxito, el cliente no espera a que termine la limpieza. Con `Depends(scope="function")` el código después del `yield` corre antes, apenas termina la función de la ruta; `get_fuente` usa el comportamiento normal.

Transición: ¿qué pasa si falta ese `finally`?

## Las conexiones abiertas crecen cada día. ¿Qué línea causa el fallo? {.pregunta tipo=E3 fuente="Capítulo 8, §4: demo_sin_finally.py"}

Un compañero escribió su propia `get_fuente`, y las pruebas pasan.

```python
def get_fuente(config: Config) -> Iterator[FuenteTRM]:
    sesion = requests.Session()
    token = config.token_socrata.get_secret_value() \
        if config.token_socrata else None
    yield FuenteDatosGov(url=str(config.url_fuente), token=token,
                         timeout=config.timeout_s, sesion=sesion)
    sesion.close()
```

::: respuesta
**`sesion.close()`, que no está en un `finally`.** Si la ruta lanza una excepción, llega al `yield` y el cierre no corre: con dos 404 quedan 2 sesiones abiertas.
:::

???
La línea del token va partida con `\`; en el material es una sola. Cuando la ruta lanza una excepción, FastAPI se la devuelve a la dependencia en el `yield`. Con éxito sí cierra, y por eso las pruebas del camino feliz no lo ven. Las demás líneas son las de `trm-api`, sin el `try`.

Transición: la configuración se lee una vez. Pero, ¿cuándo?

# Arrancar o no arrancar {seccion=arranque}

> ¿Qué es peor: un servicio que no arranca, o uno que parece sano y no lo está?

???
Unos 16 minutos. Con solo `lru_cache` y `Depends`, `Settings` se construye en la primera petición que la pide.

Transición: predigan qué pasa con un nivel inválido.

## Sin `lifespan`, con `TRM_NIVEL_VAR=1.5`, ¿qué pasa al lanzar uvicorn? {.pregunta tipo=E2}

- No arranca: escribe el error de validación y termina el proceso
- Arranca, y la primera ruta que usa la configuración da 500
- Arranca y usa 0.95, el valor por defecto de Settings
- Arranca, y cada ruta responde 422 al cliente que la llame

::: respuesta
**Arranca, y la primera ruta que usa la configuración da 500.** El `lifespan` adelanta esa primera llamada a `get_settings` al arranque.
:::

???
Es una pregunta de la síntesis, adelantada como predicción. La siguiente diapositiva lo muestra ejecutado.

Transición: los dos arranques, lado a lado.

## Sin `lifespan` el servicio parece sano y el error espera al primer cliente {fuente="Capítulo 8, §5: figura 3, demo_arranque.py con uvicorn 0.56.0"}

| Momento | Sin `lifespan` | Con `lifespan` (`trm-api`) |
|---|---|---|
| Arranque | `Application startup complete.` | `Application startup failed. Exiting.` |
| `GET /health` | 200 | No hay quien responda |
| La primera ruta que usa la configuración | 500 | No hay quien responda |
| Quién se entera | El primer cliente | Quien despliega |

???
Con `lifespan`, el proceso termina con código 3 sin haber atendido a nadie. `/health` responde 200 porque no usa la configuración; una plataforma que vigila con `/health`, como en los capítulos 11 y 12, daría por sano el servicio roto.

Transición: ¿cuánto código cuesta evitarlo?

## El `lifespan` adelanta la validación al arranque {fuente="Ramírez (s. f.-c), «Use a lifespan context manager»"}

```python src/app.py (recorte) {resaltar=3,7}
@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    get_settings()
    yield

app = FastAPI(
    lifespan=ciclo_de_vida,
    title="trm-api",
    …
)
```

Lo de antes del `yield` corre al arrancar; lo de después, al apagar.

???
Se quitaron la docstring, la versión y la descripción. Además, la configuración ya queda en la caché. FastAPI 0.166 trae dependencias de arranque (`scope="lifespan"`) y ahora las recomienda antes que la función `lifespan`; el curso fija 0.165.2, donde el `scope` solo admite `"function"` y `"request"`. En las pruebas, solo `with TestClient(app)` corre el `lifespan`.

Transición: y si la primera llamada falla, ¿la caché guarda el error?

## `lru_cache` no guarda el error, pero sí el resultado {fuente="Capítulo 8, §5: demo_excepcion.py"}

```python demo_excepcion.py (recorte) {resaltar=8-9}
os.environ["TRM_NIVEL_VAR"] = "1.5"
try:
    get_settings()
except ValidationError as e:
    print("Primera llamada:", e.errors()[0]["msg"])
os.environ["TRM_NIVEL_VAR"] = "0.99"
print("Segunda llamada:", get_settings().nivel_var)
os.environ["TRM_NIVEL_VAR"] = "0.9"  # y la cambia otra vez
print("Tercera llamada:", get_settings().nivel_var, "(sigue la de antes)")
get_settings.cache_clear()
print("Tras cache_clear():", get_settings().nivel_var)
```

La tercera llamada imprime **0.99** aunque la variable ya diga 0.9; tras `cache_clear()`, 0.9.

???
Se quitaron los import, los print de `cache_info()` y un comentario. La salida completa: «Primera llamada: Input should be less than 1», «Segunda llamada: 0.99», «Tercera llamada: 0.99 (sigue la de antes)» y «Tras cache_clear(): 0.9». La llamada que falla deja `currsize=0`, y la siguiente vuelve a intentar. El resultado bueno se queda hasta reiniciar o llamar a `cache_clear()`.

Transición: ¿y cuántas cachés hay en producción?

## «Una vez» quiere decir una vez por proceso {.idea fuente="Christie (s. f.), «Production»; capítulo 8, §5: demo_workers.py"}

Con `--workers 2` hay dos arranques, dos validaciones y dos cachés de `get_settings`. Si cambia la configuración, reinicie el servicio entero.

???
Cada proceso es un programa aparte, con su propia memoria. Lo mismo vale para las dependencias de arranque de FastAPI 0.166.

Transición: ¿no bastaba con una variable del módulo?

## Las dos versiones leen la configuración una vez por proceso {columnas=1:1 .arriba fuente="Capítulo 8, §5"}

```python A: dependencia (trm-api)
# dependencias.py
@lru_cache
def get_settings() -> Settings:
    return Settings()

Config = Annotated[Settings, Depends(get_settings)]

# en la ruta
def trm_revision(serie: SerieDelRango,
                 config: Config): ...
```

|||

```python B: variable del módulo
# config.py
settings = Settings()

# en la ruta
from config import settings

def trm_revision(
    serie: SerieDelRango): ...  # usa settings
```

???
B es más corta. Dejar que lean las dos antes de pasar.

Transición: entonces, ¿en qué se diferencian?

## ¿En qué se diferencian la versión A y la versión B? {.pregunta tipo=E4}

- En nada: B es la misma idea, escrita con menos líneas de código
- B lee el `.env` en cada petición, y A lo lee una sola vez por proceso
- B valida al importar; `dependency_overrides` no la sustituye
- A no puede validar al arrancar, y B sí lo hace en el `lifespan`

::: respuesta
**B valida al importar; `dependency_overrides` no la sustituye.** Cualquier import exige una configuración válida, y la ruta no declara nada que sustituir.
:::

???
En B, `Settings()` corre al importar `config.py`, incluidas las pruebas, que así leen el `.env` de quien las corre. Habría que volver al `monkeypatch` del capítulo 7.

Transición: eso lleva a las pruebas.

# Pruebas con dependencias sustituidas {seccion=pruebas}

> ¿Cómo probar el servicio sin red, sin su `.env` y sin tocar ningún módulo?

???
Unos 10 minutos. En `cap-07`, el `conftest.py` cambiaba `servicio.fuente` y `servicio.hoy` con `monkeypatch`: las pruebas tenían que conocer una variable interna, y si alguien cambiaba la forma del import, la prueba seguía pasando contra la fuente real.

Transición: ahora se nombran funciones.

## Las pruebas sustituyen funciones, no variables internas {fuente="Ramírez (s. f.-g), «Use the app.dependency_overrides attribute»"}

```python tests/conftest.py (recorte) {resaltar=4,6,10-12}
@pytest.fixture
def sustituir():
    def poner(dependencia, valor):
        modulo.app.dependency_overrides[dependencia] = lambda: valor
    yield poner
    modulo.app.dependency_overrides.clear()

@pytest.fixture
def cliente(monkeypatch, sustituir):
    sustituir(get_settings, Settings(_env_file=None))
    sustituir(get_fuente, FuenteMuestra(NOVIEMBRE))
    sustituir(hoy, date(2026, 11, 30))
    …
    return TestClient(modulo.app)
```

???
Se quitaron docstrings, comentarios y las dos líneas que vacían las exposiciones. La clave del diccionario es la dependencia original; el valor, la función que se llama en su lugar. `clear()` importa: el objeto `app` lo comparten todas las pruebas y una sustitución que se queda contamina la siguiente.

Transición: con esto se puede cambiar la configuración en una prueba.

## El nivel se cambia en la prueba sin tocar el entorno ni ningún archivo {fuente="Capítulo 8, §6: demo_overrides.py"}

```python
app.dependency_overrides[get_settings] = \
    lambda: Settings(_env_file=None, nivel_var=0.9)
```

VaR de noviembre, sin `nivel` en la consulta:

| Configuración | Respuesta |
|---|---|
| Por defecto, 0,95 | 422 `pocas_observaciones` |
| Sustituida, 0,9 | 200, con `'nivel': 0.9` y 16 rendimientos |

???
La línea va partida con `\`. Con 0,95, noviembre no alcanza por la regla del capítulo 7. Preguntar antes de mostrar la tabla qué cambia entre las dos filas. Tras `clear()`, el diccionario queda vacío.

Transición: ¿y por qué ese `_env_file=None`?

## ¿Por qué `conftest.py` sustituye `get_settings` por `Settings(_env_file=None)`? {.pregunta etiqueta="Pregunta para la clase" fuente="Pydantic (s. f.), «Dotenv (.env) support»"}

- Porque sin el .env las pruebas corren más rápido
- Para que las pruebas no lean el .env de quien las corre
- Porque Settings no se puede crear dentro de pytest
- Para que el token de Socrata quede oculto en las pruebas

::: respuesta
**Para que las pruebas no lean el `.env` de quien las corre.** Si no, pasarían en un computador y fallarían en otro.
:::

???
Sin archivo cuentan los valores por defecto y lo que la prueba pase como argumento.

Transición: queda probar el cierre de la sesión.

## Una dependencia con `yield` se prueba sola con `next()` y `close()` {fuente="Capítulo 8, §6: tests/test_config.py"}

```python tests/test_config.py {resaltar=3,7}
def test_la_fuente_cierra_su_sesion(sin_entorno):
    dependencia = get_fuente(Settings())
    fuente = next(dependencia)
    sesion = fuente.sesion  # type: ignore[attr-defined]
    cerrada = []
    sesion.close = lambda: cerrada.append(True)
    dependencia.close()
    assert cerrada == [True]
```

???
Se quitó el comentario de `close()`: hace lo que hace FastAPI al terminar la petición. Una dependencia es una función; no hace falta FastAPI para probarla. El capítulo 10 vuelve sobre las pruebas.

Transición: ahora, a sus manos.

# El trabajo autónomo {seccion=autonomo}

> ¿Qué valores de su proyecto no deberían estar en el código?

???
Unos 7 minutos, y la práctica en la sesión.

Transición: primero el reto, en `trm-api`.

## El reto: la configuración y las dependencias en `trm-api`, un commit por paso {fuente="Capítulo 8, §6: el reto"}

::: flujo
1. **`config.py`** — `Settings` con prefijo, seis campos y `.env.example`
2. **`dependencias.py`** — `lru_cache`, `yield` con `finally`, `hoy` y `serie_del_rango`
3. **Rutas** — reciben lo que necesitan; el nivel del VaR, opcional
4. **`lifespan`** — valida al arrancar
5. **Pruebas** — `dependency_overrides`: orden, claves ajenas, token oculto, arranque y cierre
:::

???
Se parte de `trm-api` en `cap-07`. Sabe que está bien si: con el Wi-Fi apagado pasa `python -m pytest`; `TRM_NIVEL_VAR=1.5` termina con «Application startup failed. Exiting.»; `/openapi.json` publica `desde` y `hasta` una vez por ruta; `git status` no muestra el `.env`. Se compara con la etiqueta `cap-08`. Las pruebas cubren el orden de las fuentes, las claves ajenas, el token oculto, el arranque fallido y el cierre de la sesión. Se entrega el enlace a su copia de `trm-api`, con un commit por paso.

Transición: y lo mismo, en su proyecto.

## En su proyecto, pesan más la configuración y la inyección con arranque {fuente="Capítulo 8, §7: rúbrica"}

| Criterio | % | Lo logrado |
|---|---|---|
| Configuración fuera del código | 25 | Todo lo que cambia entre despliegues, en `Settings` con prefijo y tipos; el README da la razón de lo que quedó en el código |
| Inyección y arranque | 25 | `lru_cache` y `Depends`, validada en el `lifespan`; una dependencia común en dos rutas o más |
| Secretos | 20 | `.env.example` sin secretos y con él arranca; `.env` ignorado; `SecretStr`; nada en el historial |
| Pruebas | 20 | Con `dependency_overrides`, sin leer el `.env`, con arranque fallido; `pytest` pasa sin Wi-Fi |
| README | 10 | Qué copiar, desde dónde lanzar y qué variables hay |

> Trabajo propio: si el dominio o el código coinciden con `trm-api` o con otro estudiante, no se califica.

???
Tabla resumida de la sección 7, que trae los tres niveles de desempeño. La condición de entrada incluye el código generado con IA sin declarar. Si el proyecto ya tiene base, honre `DATABASE_URL`: con prefijo, el campo lleva `AliasChoices` con los dos nombres (sección 2). Este trabajo es insumo de B1 y B2 del Taller del Corte II; no se califica dos veces. La fecha se fija en la plataforma.

Transición: volvamos a la pregunta del comité.

## Lo que se lleva hoy {.cierre}

- Pasar al 99 % en `cap-08`: cambiar `TRM_NIVEL_VAR` y reiniciar, sin tocar el código
- Los secretos van en `.env` o en el servidor; `.env.example` sí se versiona
- La ruta declara lo que necesita; lo que abre con `yield` se cierra en un `finally`
- Con el `lifespan`, una configuración inválida no deja arrancar
- Las pruebas sustituyen dependencias y no leen el `.env` de nadie

???
Volver a la lista de pasos del tablero: editar, commit, pruebas y despliegue se cambian por una variable y un reinicio. Y si alguien escribe 1,5, el servicio no arranca. El capítulo 9 usa el mismo patrón con `get_db` y la base de datos.
