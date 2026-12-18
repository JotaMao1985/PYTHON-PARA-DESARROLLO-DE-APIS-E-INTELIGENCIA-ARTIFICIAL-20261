# Plan de mejora del contenido del capítulo 12 — borrador para aprobación

> Escrito el 2026-12-15 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c12`, carpeta `Capítulos/Línea base c12/`);
> - D10: el caso conductor es `trm-api`;
> - los capítulos 1 a 11 ya reescritos.
>
> Archivo: `12_Python_para_APIS_IA_Despliegue_PaaS_y_CI_CD.html`, en la rama `claude/course-content-improvement-9d5a81`.

## Contexto

### Qué le prometen los capítulos anteriores
- **El 5:** la ruta `/health` «vuelve en el despliegue de la semana 12».
- **El 8:** en Render, `DATABASE_URL` la defines tú.
- **El 9:** Render le da PostgreSQL al servicio; la migración corre antes de uvicorn; `VARCHAR(50)` se cumple y `postgresql://` usa psycopg.
- **El 10:** las pruebas pasan «en tu máquina y en la CI»; la rama de código que solo se recorre con PostgreSQL por fin se recorre; y las pruebas de punta a punta «tendrán sentido cuando haya un servicio desplegado».
- **El 11:** cada push corre la suite en otra máquina, `trm-api` se despliega, la imagen se guarda en un registro, y vuelven `PORT` y la pregunta de dónde quedan los datos.
- **`DISENO.md`, `cap-12`:** «Render y GitHub Actions (CI sin red); atribución CC BY-SA en `GET /`»; prueba: «CI en verde».

### Qué pide el syllabus
- **Teoría:** el concepto de PaaS, variables de entorno en producción y en desarrollo, CI con GitHub Actions, logs de producción.
- **Práctica:** «Conectar el repositorio a Render, configurar el entorno y desplegar la imagen de la semana 11».

### Qué evalúa ya lo publicado
- **Proyecto integrador, criterio 13 (7 %):** Docker, despliegue en Render con URL pública y `/docs`, y CI que corra pytest en cada push.

### Lo que se conserva
- `${PORT:-8000}` y escuchar en `0.0.0.0`;
- la diferencia entre entrega y despliegue continuos;
- proteger la rama principal, con sus condiciones;
- los niveles de registro, el formato perezoso y `logger.exception`;
- no escribir datos sensibles en los registros, y rotar primero un secreto filtrado;
- la distinción entre «está vivo» y «puede atender».

## Lo que encontró la línea base

| Medida | Valor |
|---|---|
| Secciones / figuras / ejercicios | 9 / 5 / 7 |
| Menciones de `trm-api` o la TRM | 0 |
| Afirmaciones inventariadas | 114 |
| Contradichas / dudosas / sostenidas | 35 / 49 / 30 |
| Citas con fuente y fecha | 0 (ocho enlaces al final) |

El ejemplo se armó y se ejecutó. Hubo que completarlo, porque el capítulo no muestra ni `requirements.txt` ni el cálculo de la regresión. Un refutador independiente revisó las 80 críticas con comprobaciones propias: cambió 16, casi todas a favor del capítulo, y encontró 7 problemas nuevos.

### Lo más grave
1. **El caso no es el del curso.** El capítulo despliega `encuestas-api`, con tres rutas de las que solo muestra una. No menciona la TRM ni `trm-api`. Para comprobar la base en producción pide `GET /resumen/media`, que con su código responde 404.
2. **Los pasos en Render son de Railway.** «New Project ▸ Deploy from GitHub repo», «Settings ▸ Networking» y `${{Postgres.DATABASE_URL}}` no son de Render. Quedan además «ambos proveedores» y un comentario de borrador visible en la página: `/* TODO revisar lang */`.
3. **La CI y el despliegue quedan a medio conectar.** El capítulo exige proteger `main`, y está bien. Pero no dice que la regla clásica no obliga al dueño del repositorio, ni que Render publica cada push a `main` aunque la CI falle, salvo que se elija «After CI Checks Pass».
4. **No dice qué pasa con los datos.** En el plan gratuito el disco se borra en cada despliegue, reinicio o suspensión. El capítulo no crea la base, no la migra y no instala el driver.
5. **Código que falla:**
   - la solución 7.2 termina en `SettingsError`;
   - el `main.py` que muestra no monta ningún router: `/healthz` responde 404 y `/docs` sale vacía;
   - `gh workflow run ci.yml` necesita un disparador que el archivo no tiene.

   Además, la CI y el Dockerfile instalan el mismo `requirements.txt`: o `pytest` falta en la CI, o viaja a producción.
6. **El registro de ejemplo es imposible.** `LinAlgError` hereda de `ValueError`, así que la matriz singular sale como aviso y 422, sin traza. El capítulo muestra un ERROR con 500, y construye sobre él el ejercicio 7.4.
7. **Cifras inventadas.** Cuatro de las cinco figuras: control y operación, «endurecimiento», segundos por fase del pipeline y porcentaje de eventos por nivel. También «el 95 % de los casos».
8. **Versiones atrasadas.** `checkout` va tres versiones mayores atrás y `setup-python`, dos. Hoy las dos van en la v7.
9. **Evaluación:** siete ejercicios en impersonal, sin entregable ni quiz, y ocho enlaces que ninguna frase cita. La solución 7.6 vale para Kubernetes, no para Render, que consulta una sola ruta.

### Lo que se comprobó para el plan
Con un prototipo de `trm-api` `cap-12` y Docker 29.8.2 en un Mac arm64, el 15 de diciembre de 2026. Las salidas están en `Vault/Capítulos/Línea base c12/ejecuciones/`. **Nada se ha desplegado todavía en Render ni ejecutado en GitHub.**

**1. La imagen del 11 no arranca con PostgreSQL:** le falta el driver. Con `psycopg[binary]` 3.3.10:
- pasan las 148 pruebas con las migraciones en PostgreSQL 16;
- las 9 peticiones de `comparar.py` responden igual que con SQLite;
- la imagen pasa de 390 a 411 MB.

**2. El arranque depende de la CPU.** Primera respuesta de `trm-api`:

| Recursos | Tiempo |
|---|---|
| Sin límites | 1,2 s |
| 0,5 CPU y 512 MB (el primer plan de pago) | 2,2 s |
| 0,1 CPU y 512 MB (el plan gratuito) | 15,4 s |

Cuando el servicio está suspendido, Render dice que volver toma «about one minute». Cuánto de ese minuto es el arranque se sabrá al desplegar.

**3. Los datos.** Al borrar el contenedor, la exposición se pierde con SQLite y sigue con PostgreSQL aparte.

**4. La base se cae con el servicio en marcha:** `/health` responde 200 y `/exposiciones`, 500.

**5. Dos migraciones a la vez chocan.** Dos `alembic upgrade head` simultáneos sobre una base vacía: en 5 de 5 intentos uno falla.

**6. Render define `WEB_CONCURRENCY` y uvicorn la obedece.** Con 2, arrancan dos procesos y la memoria pasa de 79 a 189 MB. La migración corre una sola vez.

**7. Los registros salen en dos formatos:** uvicorn y Alembic escriben con el suyo. Un `registros.py` corto deja casi todo en un formato, en UTC; unas pocas líneas del arranque siguen aparte.

**8. `ci.yml` y `render.yaml`** son válidos contra sus esquemas oficiales.

### Lo que fija el plan gratuito de Render
Consultado el 15 de diciembre de 2026:
- sin consola y sin «pre-deploy command»: la migración solo puede ir en el arranque;
- una sola instancia, 750 horas al mes, suspensión a los 15 minutos sin tráfico;
- PostgreSQL gratuito: 1 GB, vence a los 30 días, con 14 más para pasarlo a un plan de pago; una base por espacio de trabajo;
- registros durante 7 días, sin descarga documentada;
- volver atrás, solo a los dos despliegues anteriores.

## Decisiones que necesita el docente

### C12-A · ¿Se publica `trm-api` y se despliega de verdad?
- **Recomendado:** sí. El capítulo trata de publicar, y sin hacerlo sus tiempos y registros no tendrían de dónde salir. Son tres pasos, y cada uno se confirma contigo en su momento:
  1. crear en tu GitHub el repositorio público `trm-api`, con su historia y sus etiquetas `cap-N`. Busqué credenciales en la historia y no encontré ninguna; repito la búsqueda justo antes de publicar. Los commits llevan tu correo de la UNAL, que ya es público en el repositorio del curso;
  2. tú entras a Render con tu cuenta y autorizas ese repositorio. La contraseña y la autorización son tuyas;
  3. se crean el servicio y la base gratuitos desde `render.yaml`, sin tarjeta según la guía de Render.

  El capítulo muestra lo observado con su fecha, y no promete que la URL siga viva: la base gratuita vence a los 30 días.
- **Alternativa:** solo evidencia local y documentación citada. Se enseña el mismo contenido, pero sin una ejecución real de la CI, sin tiempos de Render y sin sus registros.

### C12-B (D10) · ¿Con qué caso y con qué eje?
- **Recomendado:** `trm-api` `cap-12`, y la pregunta «¿qué puede fallar entre tu máquina y la URL pública, y quién se da cuenta?». El recorrido:
  1. qué pone la plataforma y qué pones tú;
  2. la CI: cada push, en una máquina limpia;
  3. la configuración del despliegue: variables, secretos y `PORT`;
  4. el despliegue: `render.yaml`, la sonda y esperar a la CI;
  5. los datos: perderlos primero, y después PostgreSQL;
  6. los registros: leer un fallo real;
  7. cuando sale mal: despliegue que no arranca, volver atrás y la suspensión.

  Se quitan la tabla de cinco proveedores y las cuatro figuras inventadas.
- **Alternativa:** el temario del heredado, corregido sobre Render.

### C12-C · ¿Qué base en producción?
- **Recomendado:** PostgreSQL gratuito de Render, después de mostrar qué se pierde con SQLite. Implica `psycopg[binary]` en `requirements.txt` y en el lock. Se dice claramente que vence a los 30 días: quien entregue el proyecto tiene que crearla cerca de la fecha.
- **Alternativa:** SQLite en el disco del servicio. No tiene costo ni vencimiento, pero los datos se borran en cada despliegue o suspensión.

### C12-D · ¿Quién migra?
- **Recomendado:** el `CMD` del 11 (`alembic upgrade head && exec uvicorn …`). En el plan gratuito es la única vía, y con una sola instancia sirve. Se muestra el choque de dos migraciones a la vez, y que en un plan de pago va en el «pre-deploy command».
- **Alternativa:** correrla desde tu máquina con la URL externa antes de cada despliegue. Es fácil olvidarla.

### C12-E · ¿Cómo queda la CI?
- **Recomendado:** un `ci.yml` con dos trabajos en paralelo: `pruebas` (mypy, pytest y las migraciones en PostgreSQL) e `imagen` (la construye y corre la suite adentro). Corre con cada push a cualquier rama, con cada PR y a mano.
  - **Cobertura:** con un umbral de 95 %, que avisa si alguien agrega código sin probar. Se repite lo del 10: no dice si las pruebas detectan errores.
  - **Sin ruff:** `trm-api` no lo usa, y mypy ya está.
  - **Acciones:** `checkout@v7` y `setup-python@v7`. Un recuadro explica fijarlas por SHA o con el nuevo archivo de bloqueo de GitHub.
- **Alternativa:** un solo trabajo con pytest, como pide el proyecto. Más corto, pero no prueba ni PostgreSQL ni la imagen.

### C12-F · ¿Qué pasa si la CI falla?
- **Recomendado:** Render espera a la CI (`autoDeployTrigger: checksPass`), y la regla de `main` exige los dos checks. Se demuestra con un PR que lleva una mutación del capítulo 10: queda en rojo y no se publica.
- **Alternativa:** solo la regla de `main`. No cubre el push directo del dueño del repositorio, al que la regla clásica no obliga por defecto.

### C12-G · ¿`render.yaml` o el panel?
- **Recomendado:** `render.yaml`, que queda versionado y se valida contra su esquema, con una tabla de a qué campo del panel corresponde cada línea. Fija `WEB_CONCURRENCY` en 1, para que el número de procesos sea una decisión y no una sorpresa.
- **Alternativa:** el recorrido por el panel, paso a paso. Es más visual, pero envejece rápido: es lo que le pasó al heredado.

### C12-H · ¿Qué se hace con los registros?
- **Recomendado:** un `registros.py` corto con `dictConfig`: texto, UTC, una sola salida y sin las líneas de la sonda. El nivel se valida al arrancar: hoy, en el capítulo, un nivel mal escrito pasa sin aviso. El ejercicio central es diagnosticar un fallo provocado de `trm-api` leyendo su registro. JSON, en una frase con su fuente.
- **Alternativa:** dejar el formato de uvicorn y enseñar solo a leerlo.

### C12-I · ¿La sonda pregunta por la base?
- **Recomendado:** no. `/health` sigue como está desde el 5. Render reinicia el servicio cuando la sonda falla durante 60 segundos, y reiniciar no arregla una base caída. Se discute con la prueba hecha.
- **Alternativa:** agregar `/ready`, que consulte la base, sin conectarla a Render.

### C12-J · ¿Cómo se atribuyen los datos?
- **Recomendado:** lo previsto en `DISENO.md`: `GET /` dice de dónde salen los datos, quién los publica, su licencia con enlace y qué se les cambió. Ya funciona en el prototipo, con su prueba.
- **Alternativa:** solo en el README y en la descripción de `/docs`.

### C12-K · ¿Evaluación y ejercicios?
- **Recomendado:**
  - E1–E8 con entregable, y un reto: el criterio 13 en miniatura sobre el proyecto propio;
  - un quiz de 5, donde ninguna respuesta correcta es la única más larga;
  - 7 preguntas de sustentación, al vault.

  Los ejercicios que exigen cuenta en Render traen una variante local, con Docker, para quien no pueda abrirla.
- **Alternativa:** los siete ejercicios actuales, tuteados y corregidos.

### C12-L · ¿Qué fuentes? (tanda 13 en Zotero)
Todas con identificador verificado; nada de memoria:
- **NIST SP 800-145:** la definición de PaaS;
- **Render:** plan gratuito, despliegues, sondas, variables, base de datos, registros, Blueprint, rollbacks y Docker;
- **GitHub Docs:** eventos, sintaxis, servicio de PostgreSQL, secretos, ramas protegidas y uso seguro;
- **Fowler:** «Continuous Integration» (revisión de 2024);
- **Python:** la guía de logging y `PYTHONUNBUFFERED`;
- **OWASP:** Logging Cheat Sheet;
- **SQLAlchemy:** el dialecto de PostgreSQL.

Ya están en Zotero: `wiggins-twelvefactor`, `cc-by-sa-40`, `render-doc-web-services`, `render-doc-python`, `uvicorn-doc-settings`, `uvicorn-doc-deployment`, `github-doc-sensitive-data`, `pydantic-settings-doc`, `python-doc-logging314` y `alembic-doc-tutorial`.

Los dos artículos sobre CI (Vasilescu et al., 2015, y Hilton et al., 2016) quedan fuera: no encontré una versión de acceso abierto con licencia, y por D04 no respaldan afirmaciones.

## Fases

### Fase 1 · Fuentes
- Tanda 13, con un verificador de metadatos antes de importar.

### Fase 2 · `trm-api` `cap-12`
- `psycopg[binary]`, el lock, y `test_entorno.py` leyendo paquetes con extras.
- `base_migrada` contra SQLite o PostgreSQL, según una variable.
- `ci.yml`, `render.yaml`, `registros.py` y `GET /`, con sus pruebas. mypy marca hoy un error en `registros.py`: se corrige aquí.
- README y `DISENO.md` al día. La suite, en local y en la imagen. Etiqueta `cap-12`.

### Fase 3 · Publicar y desplegar (si se aprueba C12-A)
- Repositorio, primera CI, despliegue y PR en rojo, cada paso con tu confirmación.
- Se guardan con fecha los tiempos, los registros y la comparación de `comparar.py` entre la máquina local y la URL pública: es la prueba de punta a punta que prometió el 10.

### Fase 4 · Plataforma y CI
### Fase 5 · Configuración y despliegue
### Fase 6 · Datos, registros y fallos

### Fase 7 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - el recorrido de un commit hasta la URL, y dónde se detiene si algo falla;
  - los tiempos de una ejecución real de la CI y del despliegue;
  - qué sobrevive a un despliegue, a un reinicio y a una suspensión.
- E1–E8, el reto, el quiz y las preguntas al vault.

### Fase 8 · Ajustes en otros capítulos
- Solo si lo desplegado contradice lo que adelantan el 5, el 8, el 9 o el 11.

### Fase 9 · Cierre
- Las citas pasan por la cadena del 11: notas, verificador Opus, segunda lectura, registro y verificadores.
- El navegador a 375 px. Los commits.

## Fuera de este capítulo
- **El 13** usa `https://encuestas-api.onrender.com`: se corrige al reescribirlo.
- **El proyecto integrador.** Cambiarlo es tocar la evaluación, y lo decides tú. Propongo revisar:
  - «cold start ~30 s»: Render dice cerca de un minuto;
  - `checkout@v4` y `setup-python@v5`;
  - avisar que la base gratuita vence a los 30 días;
  - «imagen final < 200 MB», pendiente desde el 11.
- **La presentación del 12:** no existe todavía; se hace después, si la quieres.
- Servidores propios, Kubernetes, métricas y trazas.

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas: Opus en contexto limpio, dos lecturas.
- Metadatos de la tanda 13: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; los tiempos y los registros, congelados en archivos y con fecha.
- **Secretos:** ni la URL de la base ni un token aparecen en el repositorio, en el capítulo o en los registros mostrados.
- **Docker:** solo se borra lo creado aquí.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las de la línea base quedan en un estado final.
- **Criterio 13 del proyecto:** cada cosa que pide tiene dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
