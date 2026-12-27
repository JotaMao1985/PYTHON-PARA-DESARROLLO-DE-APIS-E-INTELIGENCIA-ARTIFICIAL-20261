---
modulo: ../../12_Python_para_APIS_IA_Despliegue_PaaS_y_CI_CD.html
agenda: si
duracion: 90
lema: "Un 200 dice que hay un servicio. No dice que sea el suyo, ni que tenga sus datos."
---

<!--
  Semana 12 · Despliegue, PaaS y CI/CD. Hecha sobre el capítulo reescrito (trm-api en la
  etiqueta cap-12). 90 minutos de exposición; la práctica con el tiempo restante.

  El arco:
  · La pregunta: ¿qué puede fallar entre su máquina y la URL pública, y quién se da cuenta?
  · Lo que hace falta: saber qué pone la plataforma (1), comprobar cada cambio en otra máquina
    (2), que el rojo detenga algo (3), describir el despliegue (4), poner los datos donde no se
    pierdan (5), escribir un registro (6) y diagnosticar con él (7).
  · La respuesta, en el cierre: la CI ve los errores del código; el despliegue, los de
    configuración que impiden arrancar; lo demás lo ve quien usa el servicio, y el registro
    dice por qué.

  Quedan en el material: los comandos para practicar sin Render (§1), la tabla de correspondencia
  entre render.yaml y el panel (§5), la tabla de niveles de registro (§7), el emparejamiento de
  síntomas y el reto «Rómpalo para otro» completo (§8), y las preguntas de la síntesis no usadas.
-->

## ¿Qué puede fallar entre su máquina y la URL pública, y quién se da cuenta? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 12, §1"}

El 16 de diciembre de 2026 se puso, a propósito, una palabra mala en la configuración de `trm-api`. El despliegue falló a los tres minutos y medio.

???
Es la historia del comienzo del capítulo. Pedir respuestas rápidas a las dos mitades: qué puede fallar y quién avisa («las pruebas», «Render», «un usuario»). Anotarlas en el tablero: el cierre vuelve a ellas. No contar todavía qué pasó con la URL durante la falla.

Transición: antes de buscar fallas, hay que saber quién pone cada cosa.

# Qué pone la plataforma {seccion=plataforma}

> Cuando el servicio deja su portátil, ¿qué sigue siendo responsabilidad suya?

???
Unos 9 minutos.

Transición: el reparto, para trm-api.

## Render pone la máquina y la dirección; el código y los datos siguen siendo suyos {fuente="Mell y Grance (2011), §2, «Platform as a Service (PaaS)»; criterio del docente, sobre trm-api en cap-12"}

| Lo que hace falta | Quién lo pone |
|---|---|
| La máquina, la red y la dirección con HTTPS | Render |
| El sistema, Python y los paquetes | Usted, en la imagen |
| Construir esa imagen y guardarla | Render |
| Que el código funcione | Usted: `tests/` y `ci.yml` |
| Cambiar de versión sin cortar | Render, si su `/health` avisa cuándo puede atender |
| Que los datos no se pierdan | Usted: la plataforma no avisa |

???
En una plataforma como servicio (PaaS), según el NIST, usted no administra la red, los servidores, el sistema operativo ni el almacenamiento; sí controla la aplicación y, a veces, la configuración del entorno. El puerto y la base: Render da los valores y el código los lee (render.yaml, el CMD del Dockerfile y src/config.py). Las imágenes las guarda Render en un registro privado.

Transición: ese reparto se ve en el camino de un commit.

## Cada estación detecta errores que la anterior no puede ver {.plena fuente="Capítulo 12, figura 1, sobre trm-api en cap-12"}

![Seis estaciones entre el commit y la URL](recursos/m12/plataforma-1.svg){alto=420}

???
Antes de la figura, cuatro palabras: pull request (la propuesta de llevar commits a main), flujo o workflow (el YAML que dice qué correr y cuándo), check (verde o rojo al lado del commit) y CI. Las estaciones 2 y 3 son de GitHub; la 4 y la 5, de Render. La CI no sabe qué configuración puso usted en Render, y Render no sabe si su cálculo está bien.

Transición: la plataforma tiene además sus condiciones. Un caso.

## El lunes a las 7 la página tarda casi un minuto, y después va rápido. ¿Qué pasó? {.pregunta tipo=E7}

Su proyecto ya responde en Render y el profesor lo abre.

- El cálculo es lento la primera vez y hay que optimizarlo con NumPy
- Render volvió a construir la imagen, porque el fin de semana venció la anterior
- El servicio estaba suspendido por falta de tráfico y tuvo que arrancar
- La base de datos venció y PostgreSQL la estaba creando de nuevo desde cero

::: respuesta
**El servicio estaba suspendido.** En el plan gratuito, quince minutos sin peticiones lo suspenden; la primera que llega lo despierta y espera el arranque completo.
:::

???
Es la pregunta E7 de la sección 2. Para una demostración, abrir /health unos minutos antes.

Transición: no es la única condición del plan gratuito.

## El plan gratuito alcanza para entregar, con condiciones que se notan {fuente="Render (s. f.-d), «Spinning down on idle», «Local files lost on redeploy» y otras; Render (s. f.-a), plan"}

| Condición | Qué va a ver |
|---|---|
| Se suspende tras 15 minutos sin tráfico | La primera petición tarda mucho |
| 0,1 CPU y 512 MB de memoria | Arrancar toma mucho más que en su portátil |
| El disco se borra al desplegar, reiniciar o suspender | Con SQLite pierde los datos |
| La base PostgreSQL vence a los 30 días | Si la crea hoy, apunte la fecha |
| Sin consola dentro del servicio | Le queda el registro |

???
Son condiciones consultadas el 16 de diciembre de 2026 y cambian: revisarlas antes de la entrega. La propia documentación pide no usar el plan en producción. Tras vencer la base hay 14 días para pasarla a un plan de pago; una por espacio de trabajo y sin copias de seguridad. Además, 750 horas al mes entre todos los servicios gratuitos. Medido en local: la primera respuesta llegó a los 1,2 s sin límites y a los 16 s con 0,1 CPU y 512 MB (mediana de cinco arranques, Mac arm64).

Transición: la primera defensa es correr las pruebas fuera de su máquina.

# La integración continua {seccion=ci}

> Las pruebas pasan en su portátil. ¿Pasan en una máquina que no tiene su `.env` ni sus paquetes?

???
Unos 14 minutos. Fowler define la integración continua por lo que hace el equipo: cada persona junta sus cambios al menos una vez al día y una construcción automática con pruebas revisa cada integración. GitHub Actions pone solo la parte automática: una rama que vive tres semanas no está integrada, aunque su CI esté en verde.

Transición: la configuración es un archivo del repositorio.

## Cada push y cada pull request estrenan una máquina limpia {columnas=3:2 fuente="GitHub (s. f.-d), «push», «pull_request», «workflow_dispatch»; GitHub (s. f.-i), «Runners»"}

```yaml .github/workflows/ci.yml {resaltar=2-7,10}
name: CI
on:
  push:
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  pruebas:
    runs-on: ubuntu-24.04
```

|||

- `on` dice qué lo dispara; `workflow_dispatch` agrega un botón
- `permissions`: la credencial del trabajo solo puede leer
- `runs-on` pide la máquina: sin sus paquetes ni su `.env`

???
ubuntu-24.04 nombra la versión porque ubuntu-latest cambia de sistema con el tiempo. Leer por defecto y subir el permiso solo donde haga falta es lo que recomienda la guía de seguridad de GitHub. En un repositorio público, las máquinas corrientes son gratuitas.

Transición: dentro de esa máquina, el primer trabajo.

## El trabajo `pruebas` repite las migraciones en el motor de producción {fuente="GitHub (s. f.-c), «Running jobs directly on the runner machine»; Wiggins (2017), factor X"}

```yaml .github/workflows/ci.yml (trabajo pruebas) {resaltar=1-3,10-13}
    services:
      postgres:
        image: postgres:16
    steps:
      - uses: actions/checkout@v7
      - name: Tipos
        run: python -m mypy src
      - name: La suite, con SQLite
        run: python -m pytest --cov=src --cov-branch
      - name: Las migraciones, en PostgreSQL
        env:
          URL_PRUEBAS: postgresql://trm:prueba@localhost:5432/trm
        run: python -m pytest -m migraciones … --cov-fail-under=95
```

???
Recortado: faltan env, ports y options del servicio, la preparación de Python, pip install y banderas de cobertura. services levanta un PostgreSQL al lado del trabajo, en localhost. uses corre una acción ya hecha; run, un comando. Producción usa PostgreSQL y el portátil SQLite: el Twelve-Factor desaconseja esa diferencia; trm-api la conserva y la vigila con las seis pruebas que usan migraciones. Con ese paso, src/db/sesion.py pasa del 93 al 100 % de cobertura y el total queda en 98,9 %. El umbral de 95 avisa de código sin probar, no dice si las pruebas detectan errores.

Transición: pero el código no es lo único que se entrega.

## El trabajo `imagen` prueba el `Dockerfile`: construye, levanta y pide `/health` {fuente="Capítulo 12, §3: .github/workflows/ci.yml"}

```yaml .github/workflows/ci.yml (trabajo imagen) {resaltar=6,10-11}
  imagen:
    steps:
      - name: La suite, dentro de la imagen
        run: |
          docker build --target pruebas -t trm-api:pruebas .
          docker run --rm trm-api:pruebas
      - name: La imagen que se entrega, arriba y con salud
        run: |
          docker build -t trm-api:ci .
          docker run -d --name trm -e PORT=10000 -p 10000:10000 trm-api:ci
          curl … --fail --retry 15 … http://127.0.0.1:10000/health
```

???
Recortado: runs-on, el tiempo máximo, checkout y el paso que muestra docker logs si algo falló. Los dos trabajos corren a la vez porque ninguno declara que depende del otro. Un Dockerfile que olvide copiar migraciones/ pasa pruebas y falla imagen. Sobre uses: una acción es código de otra persona que corre con su credencial; la etiqueta v7 se puede mover y el SHA completo no. Si agrega una de terceros, fíjela.

Transición: veamos si se entiende qué detecta.

## Olvida regenerar el lock y sube el cambio. ¿Qué pasa en la CI? {.pregunta tipo=E2}

Agregó `scipy` a `requirements.txt` con su versión fijada, lo usa y solo corrió `pytest tests/test_serie.py`: pasó.

- Los dos trabajos pasan, porque los dos leen `requirements.txt`
- Los dos trabajos fallan: `test_entorno.py` compara con el lock
- Falla `pruebas`, porque la máquina de GitHub no trae `scipy` instalado de fábrica
- Fallan los dos, pero solo si alguien abre un pull request hacia `main`

::: respuesta
**Los dos trabajos fallan.** `test_el_lock_se_regenero`, del capítulo 11, revisa que cada versión fijada en `requirements.txt` esté igual en `requirements.lock`, y corre en los dos.
:::

???
En el enunciado original, scipy se usa en src/serie.py. También habría fallado en su máquina si corría la suite completa. Sin esa prueba fallaría solo imagen, al levantar el servicio: la etapa servicio instala lo que dice el lock.

Transición: ¿y cuánto se demora todo esto?

## De la fusión a la URL pasaron 3 minutos y 25 segundos, la mayor parte en Render {fuente="Capítulo 12, figura 2: ejecución del 2026-12-16 en GitHub Actions y Render"}

![Es una sola corrida: cada una tarda distinto](recursos/m12/ci-1.svg){alto=400}

???
La CI terminó a los 52 s (pruebas 49, imagen 35, en paralelo); Render tardó 2 min 26 s en construir, arrancar y pasar /health. En pruebas, instalar paquetes y preparar PostgreSQL tomó más que correr las pruebas. cache: pip bajó pip install de 19 s la primera vez a 14 y 13 s en las siguientes sobre main.

Transición: un verde no demuestra que la CI sirva; hay que verla fallar.

# Un cambio en rojo {seccion=rojo}

> Una CI que nunca ha fallado, ¿sabe usted si sirve?

???
Unos 13 minutos.

Transición: se le mete un error a propósito.

## Una letra convierte la desviación muestral en poblacional, y todo sigue «funcionando» {fuente="Capítulo 12, §4: la mutación del capítulo 10, en un pull request"}

```text src/serie.py
 class SerieTRM:
         r = self.rendimientos(logaritmicos=True)
         …
-        return [statistics.stdev(r[i - ventana:i])
-                for i in range(ventana, len(r) + 1)]
+        return [statistics.pstdev(r[i - ventana:i])
+                for i in range(ventana, len(r) + 1)]
```

El programa corre, los tipos están bien y el resultado es un número razonable.

???
Las dos líneas del return se partieron para que quepan. La rama se crea con git switch -c, se sube con git push -u origin y GitHub da el enlace para abrir el pull request. Preguntar quién lo notaría mirando la respuesta.

Transición: la suite sí lo nota.

## La CI lo rechazó en cerca de un minuto, en los dos trabajos {fuente="Capítulo 12, §4: salida de la CI"}

```shell Salida de la CI
E       assert [0.010000333353334771] == [0.0141426070...047 ± 1.4e-08]
E         At index 0 diff: 0.010000333353334771 != 0.014142607056538047 ± 1.4e-08
…
FAILED tests/test_serie.py::test_la_volatilidad_es_la_desviacion_muestral …
================== 1 failed, 153 passed, 19 warnings in 2.32s ==================
```

- En el pull request se ven **cuatro** checks: el flujo corre con `push` y con `pull_request`

???
No son iguales: el de push prueba su rama; el de pull_request prueba un commit que GitHub fabrica, el que resultaría de fusionarla con main. Puede fallar solo el segundo (GitHub (s. f.-d), «How the merge branch affects your workflow»). En imagen quedaron dos pasos en rojo: se lee el primero; el otro es consecuencia, porque el contenedor nunca se creó.

Transición: pero un rojo, por sí solo, no impide nada.

## Una CI en rojo es un aviso: detener el cambio necesita una puerta {.idea icono=fa-lock}

???
En trm-api hay dos puertas y cubren cosas distintas: una en GitHub y otra en Render.

Transición: las dos, lado a lado.

## Una puerta está en GitHub y la otra en Render {fuente="GitHub (s. f.-a) y (s. f.-b); Render (s. f.-a), «autoDeployTrigger»"}

```shell git push origin main
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.
remote: - 2 of 2 required status checks are expected.
 ! [remote rejected] HEAD -> main (push declined …)
```

- **GitHub:** un *ruleset* exige pull request y los dos checks; en `trm-api` nadie puede saltarlo
- En la protección clásica, por defecto **no** obliga a quien administra
- **Render:** por defecto despliega sin mirar la CI; con `checksPass`, solo si los checks pasan

???
Salida recortada. Lo intentó el dueño del repositorio. En el panel, la opción de Render quedó como «After CI Checks Pass»: no despliega si algún check falla o si no encuentra ninguno. Las reglas son gratis en repositorios públicos; en privados hace falta un plan de pago.

Transición: ¿qué pasa si solo se pone una?

## Con una sola puerta, llega un push en rojo a `main`. ¿Qué atiende cada URL? {.pregunta tipo=E4}

**A:** protección clásica, por defecto para administradores; *On Commit*.
**B:** `main` sin reglas; *After CI Checks Pass*.
En cada uno, la dueña del repositorio sube un cambio en rojo: `git push origin main`.

- En los dos, la versión anterior: la CI en rojo detiene el despliegue
- En A, la anterior; en B, la rota, porque `main` no tiene ninguna regla
- En los dos, la rota: un push directo a `main` se despliega siempre, pase lo que pase
- En A, la versión rota; en B, la anterior, aunque `main` quedó rota

::: respuesta
**En A, la versión rota; en B, la anterior.** La protección clásica no la obliga y *On Commit* no mira la CI. En B el push entra, pero Render espera los checks. Por eso `trm-api` tiene las dos.
:::

???
Es el comparador de la sección 4. Trampa adicional: GitHub y Render dan por cumplido un check omitido. Un if: mal escrito que salte el trabajo pruebas abre las dos puertas. Con [skip ci] pasa lo contrario: el check queda pendiente y el pull request, bloqueado.

Transición: con las dos puertas, fusionar tiene una consecuencia. Aquí hay despliegue continuo: cada cambio que pasa las comprobaciones sale solo, así que quien fusiona está publicando (Fowler (2013), «Continuous Deployment»). Con entrega continua, alguien decidiría cuándo. ¿Y con qué configuración sale?

# Configurar y desplegar {seccion=despliegue}

> El código es el mismo en tres sitios. ¿Cómo sabe en cuál está?

???
Unos 13 minutos.

Transición: la respuesta es que no lo sabe.

## Tres configuraciones, y ningún archivo de `src/` pregunta «¿estoy en producción?» {fuente="Capítulo 12, §5: trm-api en cap-12"}

| Variable | Su máquina | La CI | Render |
|---|---|---|---|
| `DATABASE_URL` | SQLite (`trm.db`) | SQLite y PostgreSQL | La de `trm-db` |
| `PORT` | 8000 | 10000 (`imagen`) | 10000 |
| `WEB_CONCURRENCY` | Sin definir | Sin definir | 1 |
| `TRM_NIVEL_LOG` | `DEBUG` si quiere | Sin definir (`INFO`) | Sin definir (`INFO`) |
| De dónde sale | `.env`, fuera de git | `ci.yml` | `render.yaml` y panel |

???
El capítulo 8 sacó del código lo que cambia entre despliegues. Cada variable se decide por separado: el Twelve-Factor desaconseja agruparlas en «desarrollo» o «producción». Sin definir, PORT es 8000 y WEB_CONCURRENCY deja un proceso; en CI el PostgreSQL llega por URL_PRUEBAS. Con dos procesos, en local, la memoria pasó de 79 a 189 MiB, y el plan da 512 MB.

Transición: lo de Render está escrito en un archivo.

## `render.yaml` dice qué crear y espera a la CI, sin secretos {columnas=2:1 fuente="Render (s. f.-a), Blueprint; Render (s. f.-b); Render (s. f.-g)"}

```yaml render.yaml {resaltar=5-6,8-11}
services:
  - type: web
    name: trm-api
    runtime: docker
    healthCheckPath: /health
    autoDeployTrigger: checksPass  # espera a que la CI termine bien
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: trm-db
          property: connectionString
databases:
  - name: trm-db
```

|||

- Sin `healthCheckPath`, Render solo ve que el puerto acepte conexiones
- `fromDatabase`: la contraseña no pasa por sus manos ni por git

???
Recortado: faltan branch, region (la misma en servicio y base, porque la URL interna solo sirve dentro de ella), WEB_CONCURRENCY, el plan y la versión de la base e ipAllowList vacía, que cierra la base a conexiones de fuera. El archivo se llama Blueprint: se versiona y se revisa en un pull request. Para crearlo: New → Blueprint. El puerto no hizo falta tocarlo: el CMD del capítulo 11 ya escucha en 0.0.0.0 y en PORT.

Transición: ¿y las claves que solo usted conoce?

## Una clave que llegó a git se revoca primero; borrar el archivo no arregla nada {fuente="Render (s. f.-a), «Prompting for secret values»; GitHub (s. f.-f) y (s. f.-g)"}

- En `render.yaml`: el nombre con `sync: false`, y el valor se escribe en el panel
- En GitHub: en los *secrets* del repositorio; quien puede escribir en él puede leerlos
- Si llegó a git: **revocarla**. La clave sigue en los commits anteriores

???
render.yaml va a un repositorio público. Si agrega la variable después de crear el Blueprint, la pone a mano en el servicio. Cuando la clave ya no sirve, casi nunca hace falta reescribir la historia.

Transición: desplegado. ¿Cómo comprueba que esa dirección es la suya?

## Ese día, la dirección sin las letras daba 200 en `/health`: era otro servicio {fuente="Capítulo 12, §5: scripts/comparar.py, con las dos bases vacías"}

```shell python scripts/comparar.py (recortado)
igual    200 200 GET /health
igual    201 201 POST /exposiciones
igual    409 409 POST /exposiciones
…
igual    404 404 GET /exposiciones/99
igual    200 200 GET /trm/ultima
0 distintas de 9
```

Comparados: `127.0.0.1:8000` contra `trm-api-dt0x.onrender.com`. Para saber si es el suyo, pida algo que **solo el suyo** sabe responder.

???
El nombre trm-api estaba tomado y Render agregó letras: trm-api-dt0x. La otra dirección daba 404 en /trm/ultima. comparar.py es el del capítulo 11, ahora entre la imagen local con SQLite y Render con PostgreSQL: es una prueba de punta a punta. El servicio quedó en línea en 1 min 25 s. Ojo: ahora es público y no pide contraseña; con datos de personas no se despliega así, y esconder /docs no lo protege. La TRM es CC BY-SA 4.0: trm-api da el crédito en GET /.

Transición: de ahí el lema del capítulo.

## Un 200 dice que hay **un** servicio. No dice que sea el suyo {.idea}

???
Dejarla unos segundos. La segunda mitad del lema, los datos, es la sección siguiente.

Transición: antes, comprueben quién se mueve con cada acción.

## Con `trm-api` así configurado, ¿corre la CI? ¿Despliega Render? {.pregunta tipo=E1}

```text
on: push, pull_request, workflow_dispatch   # ci.yml
autoDeployTrigger: checksPass               # render.yaml
main: solo por pull request, con los dos checks en verde
```

| Lo que usted hace | ¿CI? | ¿Render? |
|---|---|---|
| Push a una rama, con la suite en verde | ? | ? |
| Fusiona el pull request en `main` | ? | ? |
| `git push origin main`, sin pull request | ? | ? |
| Cambia una variable en el panel y elige «Save and deploy» | ? | ? |

::: respuesta
**Sí/no · sí/sí · no/no · no/sí.** Render solo mira `main`, y la última fila es un camino a producción que no pasa por git ni por la CI.
:::

???
Es la traza de la sección 5; cada par es CI/Render, en orden de filas. El tercer caso no despliega porque la regla rechaza el push. El cuarto es el punto ciego: un valor escrito en el panel llega a producción sin que nada lo pruebe. La sección 8 hace justo eso.

Transición: el servicio está arriba. ¿Dónde quedan sus datos?

# Dónde quedan los datos {seccion=datos}

> Guarda datos el viernes, nadie toca nada. ¿Están el lunes?

???
Unos 13 minutos.

Transición: primero, perderlos a propósito.

## Con SQLite en el contenedor, el servicio nuevo responde 200 y una lista vacía {fuente="Capítulo 12, §6: en local, borrando el contenedor y levantando otro"}

```shell Borrar el contenedor y levantar otro {resaltar=4}
# 1. DATABASE_URL de la imagen: SQLite, en el disco del contenedor
POST:  {"nombre":"café","monto_usd":50000.0,"id":1}
antes: [{"nombre":"café","monto_usd":50000.0,"id":1}]
contenedor nuevo: []

# 2. DATABASE_URL=postgresql://…, un servidor aparte
POST:  {"nombre":"café","monto_usd":50000.0,"id":1}
antes: [{"nombre":"café","monto_usd":50000.0,"id":1}]
contenedor nuevo: [{"nombre":"café","monto_usd":50000.0,"id":1}]
```

No hay ningún error que leer.

???
Borrar y levantar es lo que hace un despliegue. En el plan gratuito no hay volúmenes como el del capítulo 11: los discos que persisten son de pago.

Transición: y no hace falta desplegar para que pase.

## En el plan gratuito, lo escrito en el disco no sobrevive ni a una suspensión {fuente="Capítulo 12, figura 3; Render (s. f.-d), «Local files lost on redeploy»"}

![Qué sobrevive en el plan gratuito](recursos/m12/datos-1.svg){alto=400}

???
La suspensión es la más traicionera. Las filas de la base y la dirección se comprobaron con trm-api el 16 de diciembre de 2026; la del disco es de la documentación. El componente «QueSobrevive» del material deja probarlo.

Transición: la solución es sacar los datos a otro servicio.

## La base aparte casi no cambió el código: se elige con `DATABASE_URL` {fuente="SQLAlchemy (s. f.-a), «Disconnect Handling - Pessimistic», y (s. f.-b), «psycopg»"}

```python src/db/sesion.py (fragmento) {resaltar=3}
@lru_cache
def motor_para(url: str) -> Engine:
    return crear_motor(url, pool_pre_ping=True)
```

- Entra `psycopg[binary]`, el driver, y se regenera el lock
- `pool_pre_ping`: la base aparte puede cortar una conexión guardada; se prueba antes de usarla
- La URL empieza por `postgresql://`; con `postgres://` el servicio no arranca

???
Se quitaron la docstring y el comentario de pool_pre_ping, que la segunda viñeta dice en pantalla. La imagen pasó de 390 a 411 MB. El motor guarda conexiones abiertas; con un servidor aparte pudieron cortarse mientras nadie preguntaba, y pool_pre_ping las prueba al sacarlas. El error con postgres:// es NoSuchModuleError. La base gratuita trm-db se creó el 16 de diciembre de 2026 y vence el 15 de enero de 2027, sin copias de seguridad.

Transición: la base necesita sus tablas. ¿Quién las crea?

## Dos contenedores migrando a la vez: uno se cayó en los cinco intentos {.dato cifra="5 de 5" fuente="Capítulo 12, §6: en local, sobre una base vacía; Ramírez (s. f.-b); Render (s. f.-e)"}

El `CMD` corre `alembic upgrade head` antes de uvicorn: funciona porque hay **una** sola instancia.

???
El error fue el mismo las cinco veces: psycopg.errors.UniqueViolation. La guía de FastAPI advierte que los pasos previos los debe correr un solo proceso. Render tiene el pre-deploy command, solo en planes de pago. Además, la instancia nueva migra mientras la vieja atiende: agregar una tabla no daña; borrar una columna que todavía se lee se hace en dos despliegues.

Transición: ¿y si la base se cae con el servicio en marcha?

## `/health` dice 200 con la base caída, y es una decisión {columnas=1:1 fuente="Render (s. f.-g), «HTTP health checks» y «Handling failures»"}

```shell Se detuvo PostgreSQL
GET /health 200
Internal Server Error 500
vuelve la base:
…
```

|||

- Render recomienda que la sonda consulte la base
- Si la sonda falla 15 s, deja de enviar tráfico; a los 60 s reinicia
- Con una instancia caen también las rutas sin base, y reiniciar no la arregla

???
trm-api no sigue la recomendación, y lo que pierde es el aviso: nadie se entera por /health. Lo que la recomendación protege al desplegar, una URL mal escrita, aquí lo detecta la migración del arranque. En su proyecto puede decidir lo contrario; lo que tiene que poder es explicar qué pasa en cada caso.

Transición: ojo, que «200 con la base caída» tiene una condición.

## La base venció y el lunes alguien pide `/health`. ¿Qué pasa? {.pregunta tipo=E2}

Venció el domingo, el servicio pasó la noche sin tráfico y `/health` no consulta la base.

- No responde: al despertar corre la migración, y sin base falla
- Responde 200, porque esa ruta no toca la base
- Responde 500, porque el motor no encuentra el servidor de PostgreSQL al sacar la conexión
- Responde 200 y crea una base nueva, vacía y con las tablas migradas

::: respuesta
**No responde.** Estaba suspendido: la petición lo arranca de nuevo, y el `CMD` empieza por `alembic upgrade head`. Despierto, habría respondido 200.
:::

???
Es la pregunta E2 de la sección 6; nadie ha desplegado nada. Quien pidió /health recibe un error o se cansa de esperar. En local, la imagen sin su base termina con OperationalError y código de salida 1.

Transición: en los dos casos, para saber qué pasó hay que leer.

# El registro {seccion=registros}

> Si no puede entrar al servicio, ¿de dónde saca lo que pasó?

???
Unos 11 minutos. En el plan gratuito no hay consola: lo que no quedó escrito no se sabe. El registro se escribe antes del problema.

Transición: trm-api lo resuelve con un archivo corto.

## El registro va a la salida estándar, en UTC y sin las sondas que salen bien {fuente="Wiggins (2017), factor XI; Python Software Foundation (s. f.-b), formatTime"}

```python src/registros.py {resaltar=4-5,8}
class SinSondeos(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        a = record.args  # uvicorn.access: cliente, método, ruta, versión de HTTP y código
        return not (isinstance(a, tuple) and len(a) == 5
                    and a[2] == "/health" and a[4] == 200)

class EnUTC(logging.Formatter):
    converter = staticmethod(time.gmtime)
```

- La aplicación no decide dónde se guarda: la plataforma recoge la salida

???
Recortado: se quitaron las docstrings y la función configurar, que está en la sección 7. Render pregunta por /health cada pocos segundos; una sonda que falle sí se escribe. Sin converter, Python usa la hora local. El Dockerfile define PYTHONUNBUFFERED=1 para que un print no tarde en aparecer.

Las líneas salen así: hora UTC, nivel, quién escribe y qué pasó; WARNING es algo inesperado con el programa en marcha y ERROR, algo que no pudo hacer. La salida completa y la tabla de niveles están en la sección 7. TRM_NIVEL_LOG es una lista cerrada: una palabra que no esté ahí impide arrancar.

Transición: lo que se escribe importa tanto como lo que no.

## La dirección completa queda escrita: los datos sensibles van en el cuerpo {fuente="OWASP Foundation (s. f.), «Data to exclude»; Render (s. f.-h), «Retention period»"}

- Según OWASP, normalmente **no van**: contraseñas, tokens, cadenas de conexión ni datos personales sensibles
- uvicorn escribe lo que va después del `?`: `/clientes?cedula=…` queda en el registro
- En el plan gratuito (Hobby), el registro se guarda **siete días**

???
Por eso la línea del 422 dice la ruta y la regla, no el valor que llegó. Si encuentra una falla que quiere explicar después, cópiela ese mismo día.

Transición: ahora, una traza.

## Una traza se lee de abajo hacia arriba {fuente="Capítulo 12, §7: ejecución local del 2026-12-16; contenedor renombrado y traza recortada"}

```shell Registro de la base caída {resaltar=5-6}
… INFO    uvicorn.access | … "GET /exposiciones HTTP/1.1" 500
… ERROR   uvicorn.error | Exception in ASGI application
Traceback (most recent call last):
… (205 líneas de traza)
sqlalchemy.exc.OperationalError: (psycopg.OperationalError) failed to
    resolve host 'trm-pg': [Errno -2] Name or service not known
… INFO    uvicorn.access | … "GET /exposiciones HTTP/1.1" 200
```

???
Recorte: en cada línea se cambiaron por «…» la fecha y la dirección del cliente, y se quitaron la primera petición y la línea «Background on this error». La última línea de la traza (partida en dos aquí) dice qué falló; el resto, por dónde se llegó. No hay que leer las 205 líneas: basta buscar hacia arriba la última que sea de su código. El 200 siguiente dice que el servicio se recuperó sin reiniciarse. Desde afuera solo se veía «Internal Server Error», y /health seguía en 200.

Transición: lean ustedes este.

## Estas tres líneas salieron seguidas en un proyecto de seguros. ¿Qué puede afirmar? {.pregunta tipo=E7 fuente="Ejemplo ilustrativo, con el formato de trm-api"}

```shell
…20:02:11Z INFO    uvicorn.access | … "GET /polizas/8 HTTP/1.1" 200
…20:02:14Z WARNING polizas.rechazos | POST /polizas: … ['greater_than']
…20:02:14Z INFO    uvicorn.access | … "POST /polizas HTTP/1.1" 422
```

- El servicio tiene un error al crear pólizas y hay que corregirlo antes de seguir
- La póliza 8 se creó dos veces y la segunda falló por estar repetida
- Un cliente envió un valor que no cumple una regla, y fue rechazado
- La base de datos rechazó la póliza porque el valor no cabía en la columna

::: respuesta
**Un cliente envió un valor que no cumple una regla.** El 422 es la respuesta correcta a un dato inválido: por eso es `WARNING` y no `ERROR`.
:::

???
Si aparecen cientos seguidas, lo que hay que revisar es la documentación o el cliente.

Transición: y cuando quien falla es el despliegue.

# Cuando sale mal {seccion=fallas}

> El despliegue falló. ¿Qué está respondiendo la URL en ese momento?

???
Unos 13 minutos. Pedir que contesten antes de pasar.

Transición: la respuesta está en cómo releva Render las versiones.

## La versión nueva recibe tráfico solo cuando responde bien {fuente="Render (s. f.-e), «Zero-downtime deploys»"}

::: flujo
1. **Construir** — La etapa `servicio` del `Dockerfile`
2. **Migrar y escuchar** — `alembic upgrade head` y luego uvicorn
3. **Sondear** — `GET /health` en la instancia nueva
4. **Relevar** — Las peticiones pasan a la nueva
5. **Apagar** — La anterior recibe `SIGTERM` y termina
:::

???
Antes vienen el commit en main y los dos checks en verde. En el registro, al reiniciar desde el panel, convivieron dos instancias durante unos segundos y el relevo tomó cinco segundos; en un despliegue, la documentación dice que Render espera 60 antes de apagar la anterior. La vieja termina ordenadamente porque el CMD usa exec (capítulo 11).

Transición: y si la nueva nunca responde bien.

## Con el despliegue fallando, la versión anterior respondió todas las peticiones {.dato cifra="150 de 150" fuente="Capítulo 12, §1: la misma exposición pedida a trm-api el 2026-12-16"}

La versión nueva nunca pasó la sonda, así que el tráfico no se movió.

???
Fueron 150 peticiones con un segundo de pausa, durante los tres minutos y medio que tardó en fallar el despliegue. Es el relevo de la diapositiva anterior visto desde fuera.

Transición: ahora, por qué falló.

## El panel dice «Exited with status 1». ¿Qué línea dice qué cambiar? {.pregunta tipo=E3 fuente="Capítulo 12, §8: registro de Render del despliegue, recortado"}

Se creó en el panel `TRM_NIVEL_LOG=VERBOSE`.

```text Final del registro
10:36   File "…/migraciones/env.py", line 26, in <module>
10:36     config.set_main_option("sqlalchemy.url", …)
…
10:36 pydantic_core….ValidationError: 1 validation error
10:36 nivel_log
10:36   Input should be 'DEBUG', … [input_value='VERBOSE']
10:42 ==> Port scan timeout reached, no open ports detected.
```

::: respuesta
**`Input should be 'DEBUG', …`, con `input_value='VERBOSE'`, bajo `nivel_log`.** «Port scan timeout» es cierta, pero es consecuencia: el proceso terminó antes de abrir ningún puerto.
:::

???
No hubo commit, así que la CI no opinó. Render escribió la línea del puerto seis minutos después y en rojo; la traza no tenía color. En un despliegue se busca la primera falla, no el último mensaje; dentro de la traza, la causa está al final. Un intento anterior idéntico no mostró traza en el panel: entonces, correr en su máquina la misma imagen con la misma variable (docker run -e …).

Transición: a veces la versión nueva arranca bien y está mal.

## Volver atrás recupera la imagen, no la base {fuente="Render (s. f.-i), «Triggering a rollback»; Render (s. f.-d); capítulo 12, §8"}

- Con `trm-api` tomó **31 segundos** y no construyó de nuevo; 75 de 75 peticiones respondieron
- En el plan gratuito, solo a los dos despliegues anteriores
- Si la versión mala migró la base, la buena no arranca: `Can't locate revision`

???
El despliegue de la figura de tiempos tomó 2 min 26 s. Lo de la base se probó en local, con la revisión cambiada a mano: salida 255.

Transición: queda una trampa después de volver.

## Corrige, fusiona, la CI pasa y la URL no cambia. ¿Qué revisa? {.pregunta etiqueta="Pregunta para la clase"}

Antes había vuelto atrás desde el panel, y el servicio se recuperó.

- El caché del navegador, que guarda la versión anterior
- El `ci.yml`: hay que agregarle un paso que despliegue
- La base: sigue en la versión anterior y bloquea el cambio
- *Auto-Deploy*: volver atrás lo dejó apagado

::: respuesta
***Auto-Deploy*.** Al volver atrás desde el panel, Render desactiva los despliegues automáticos para que el problema no regrese solo. Hay que encenderlos otra vez.
:::

???
Es una pregunta de «Comprueba lo que entendiste» (síntesis); Render (s. f.-i), «Reenabling automatic deploys». Nadie lo recuerda después.

Transición: hay una última lentitud que parece falla.

## La primera petición tras 17 minutos de silencio tardó 34 segundos {fuente="Capítulo 12, §8: medido el 2026-12-16 con trm-api en Render"}

```shell Cuatro peticiones seguidas {resaltar=1}
200 primera 33.770770s
200 siguiente 0.362440s
200 siguiente 0.288167s
200 siguiente 0.385139s
```

- Un cliente que espere 10 segundos vería una falla en un servicio sano

???
Render habla de cerca de un minuto: no cuente con un valor fijo. Parte de la espera es el arranque completo, con la migración. Los datos seguían ahí porque están en PostgreSQL.

Transición: ahora, en su proyecto.

# El trabajo autónomo {seccion=autonomo}

> Su API en una dirección pública, con la integración continua en verde.

???
Unos 4 minutos, y la práctica con el tiempo restante.

Transición: los pasos.

## Su evidencia de que la CI sirve es un pull request en rojo que no se pudo fusionar

::: flujo
1. **`ci.yml`** — pytest en cada push, en una máquina limpia
2. **Regla sobre `main`** — Y el pull request en rojo, guardado
3. **`render.yaml`** — La imagen del capítulo 11, esperando la CI
4. **Datos aparte** — O explique qué se pierde y por qué no importa
5. **Comprobar** — Que la URL sea la suya, con `comparar.py`
:::

**Entregas:** el repositorio, la URL pública y el enlace al pull request en rojo.

???
En el README van la URL, la insignia de la CI, las variables sin sus valores y la fecha en que vence la base; además, la atribución de los datos donde el cliente de la API pueda leerla, si la licencia la exige. Es insumo del criterio 13 del proyecto integrador; aquí no tiene puntaje. Condición de entrada: trabajo propio; un dominio o código que coincida con trm-api o con el de otro estudiante no se califica, y se remite al procedimiento de integridad académica; lo mismo el código generado con IA sin declarar. El día de la entrega: despertar la URL, revisar que la base no haya vencido y tener la imagen lista en su máquina. La fecha la fija el docente en la plataforma.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- La **CI** ve los errores del código, y una puerta hace que ese aviso detenga algo
- El **despliegue** ve la configuración que impide arrancar; la versión anterior sigue atendiendo
- Lo demás, un cálculo mal hecho que ninguna prueba cubre o una lista que amanece vacía, lo ve **quien usa** el servicio
- El porqué está en el **registro**: busque la primera falla, no el último mensaje
- Un 200 no dice que el servicio sea el suyo, ni que tenga sus datos

???
Volver a lo que el grupo dijo al principio y ubicar cada respuesta en una estación. Conviene que la falla caiga en las dos primeras, la CI y el despliegue. Puente al capítulo 13: trm-api recibe un modelo entrenado; ¿cómo se entera alguien de que dejó de acertar, si responde 200 y no hay traza?
