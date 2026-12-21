# Plan de mejora del contenido del capítulo 13 — borrador para aprobación

> Escrito el 2026-12-16 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c13`, carpeta `Capítulos/Línea base c13/`);
> - D10: el caso conductor es `trm-api`, y D10-c, abierta: qué modelo se entrena en el 13;
> - los capítulos 1 a 12 ya reescritos.
>
> Archivo: `13_Python_para_APIS_IA_Modelos_ML_en_Produccion.html`, en la rama `claude/course-content-improvement-9d5a81`.

## Contexto

### Qué le prometen los capítulos anteriores
- **El 8:** «vuelve sobre el arranque para cargar el modelo».
- **El 9:** llena `registro_prediccion`, vacía desde entonces; la actividad propia «cambiará qué se guarda, no cómo».
- **El 10:** una semilla al partir los datos o entrenar, y lo que no garantiza.
- **El 12:** un archivo más que llevar a producción, otra versión que puede no coincidir, y «¿cómo se entera alguien de que un modelo dejó de acertar?».
- **`DISENO.md`, `cap-13`:** `train.py` (volatilidad de la semana siguiente, validación temporal), `lifespan`, `POST /predict` y cada predicción guardada.

### Qué pide el syllabus
- **RA:** «Exponer un modelo entrenado mediante un endpoint eficiente y con resultados consistentes con el entrenamiento».
- **Teoría:** entrenar, serializar, cargar, predecir; Singleton; costo de las dependencias en la imagen.
- **Práctica:** entrenar, serializar con joblib y servir desde un endpoint que cargue el modelo una vez.

### Qué evalúa ya lo publicado
- **Criterio 11 del proyecto (8 %):** entrenamiento, joblib, carga única comprobable en el registro, `/predict` con Pydantic, cada predicción guardada, propósito justificado y latencia con un decorador propio.
- **Criterio 14 (3 %):** tablero con datos del servidor desplegado y errores claros. Para la nota máxima, además, pestañas por capa y textos interpretativos.

### Lo que se conserva
- cargar al arrancar y entregar el modelo con `Depends`;
- el paralelo entre `get_db` (por petición) y `get_model` (por proceso);
- que cada proceso tiene su copia;
- que abrir un pickle puede ejecutar código;
- fijar versiones y probar el modelo recién cargado con un caso conocido;
- la sección del tablero: es el único lugar del curso que lo enseña.

## Lo que encontró la línea base

| Medida | Valor |
|---|---|
| Secciones / figuras / ejercicios | 8 / 5 / 5 y 10 preguntas |
| Menciones de `trm-api` o la TRM | 0 |
| Afirmaciones inventariadas | 135 |
| Contradichas / dudosas / sostenidas | 37 / 59 / 39 |
| Citas con fuente y fecha | 0 |

El ejemplo se armó y se ejecutó con sus propias versiones, en Python 3.14.10. Un refutador independiente revisó las 99 críticas con comprobaciones propias: cambió 24, casi todas a favor del capítulo, precisó 5 y encontró 3 problemas nuevos.

### Lo más grave
1. **El caso no es el del curso.** El capítulo crea otro servicio, `iris-api`, sin base, sin configuración y sin CI. No guarda ninguna predicción, aunque el 9 y el 12 lo prometen y el criterio 11 lo exige.
2. **El tablero no muestra la predicción.** Lee `especie` y `probabilidad`, que la API no devuelve. En el navegador sale «Especie: undefined · confianza NaN %». Además apunta a `encuestas-api.onrender.com`, que responde 404.
3. **El ejemplo no corre como está escrito:**
   - `train.py` necesita pandas, que no está en `requirements.txt`;
   - las pruebas «sin necesidad de que exista» el modelo fallan las tres si no existe;
   - el primer endpoint responde 500;
   - el Dockerfile «ingenuo» tiene comentarios donde Docker no los admite;
   - la pista del ejercicio 5 sustituye algo que no es una dependencia, y no hace nada.
4. **Entrena de una forma y sirve de otra.** Ajusta con nombres de columnas y predice sin ellos. La respuesta es correcta, pero cada petición escribe dos avisos, y la consistencia que pide el RA no se desarrolla en ninguna sección.
5. **El riesgo de las versiones está al revés.** Dice que pasar de scikit-learn 1.3.2 a 1.5.2 no avisa y cambia un poco las predicciones. Ejecutado: avisa, y el bosque falla. El caso peligroso es otro: con 1.9.1 el mismo bosque carga, solo avisa, y devuelve «probabilidades» de hasta 48. La prueba de arranque del capítulo no lo detecta, porque solo mira la clase.
6. **Recomienda joblib con razones que ya no valen.** La guía actual de scikit-learn no lo recomienda sin condiciones: elige según la necesidad. Y pickle, con su protocolo 5, guarda igual de bien los arreglos grandes. Con el bosque del capítulo, pickle lee en 5 ms y joblib en 36.
7. **Cifras inventadas.** Las cuatro gráficas con datos: tamaños de archivo, 200 ms de carga (son 7), PyTorch y componentes de la imagen. La imagen «de 350 MB» ocupa 494 sin comprimir.
8. **El contenedor no se cierra bien.** Su `CMD` usa `sh -c` sin `exec`: `docker stop` espera 10 segundos y lo mata, y el cierre del `lifespan` nunca corre. El 11 ya enseñó a evitarlo.
9. **Parte los datos al azar** y no compara con ninguna referencia. Para los proyectos, que usan series, es la lección equivocada.
10. **Evaluación:** diez preguntas con la respuesta a la vista y cinco ejercicios sin entregable ni quiz. El ejercicio 3 pide una imagen de menos de 200 MB y no dice cómo medirla: comprimida cabe (unos 100 MB); sin comprimir, con scikit-learn no (la base sola ocupa 149).

### Lo que se comprobó para el plan
Con un prototipo de `trm-api` `cap-13`, el 16 de diciembre de 2026. Nada está todavía en el repositorio ni en Render.

**1. El modelo funciona, y su ventaja es modesta.** Predice cuánto se moverá la TRM en las próximas cinco observaciones a partir de lo que se movió en la última semana, el último mes y el último trimestre. Datos desde octubre de 1999, cuando la tasa empezó a flotar: 1280 semanas.

| Pronóstico | Error absoluto medio |
|---|---|
| Regresión lineal con las tres variables | 0,224 |
| Repetir el último mes | 0,254 |
| Repetir la última semana | 0,265 |

Entrenando cada año solo con los anteriores, de 2005 a 2026, le gana al último mes en 21 de 22 años. Pierde en 2021. El tipo de modelo y las variables se eligieron mirando la misma serie, así que la ventaja real puede ser algo menor: el capítulo lo dirá.

**2. La partición cambia la conclusión.** Con una fila por observación:

| | Lineal | Bosque |
|---|---|---|
| Al azar | 0,215 | **0,177** |
| En orden temporal | **0,230** | 0,269 |

Al azar parece que conviene el bosque. En orden, el bosque es peor que la regresión. Pasa porque las filas vecinas comparten datos: con semanas que no se solapan, la partición al azar ya no favorece al bosque.

**3. El modelo pesa 672 bytes, y lo que lo lee, 218 MB:**

| | `cap-12` | Con scikit-learn |
|---|---|---|
| Imagen sin comprimir | 298 MB | 516 MB |
| Memoria en reposo | 79 MB | 135 MB |
| Primera respuesta con 0,1 CPU | 15,9 s | 19,8 s |

Los tiempos sirven para comparar las dos columnas, no como cifra final: en el 12, otra medición con 0,1 CPU dio cerca de 40 s. Se vuelven a medir en Render.

El modelo son cuatro números. Con ellos y una multiplicación, la respuesta es idéntica a la de scikit-learn.

**4. El arranque protege.** Si al archivo le cambia un byte, el servicio no arranca y dice por qué. El artefacto guardado en el Mac con Python 3.14.4 da la misma respuesta en la imagen con 3.14.10.

**5. El registro sirve para evaluar.** Cada predicción se compara después con lo que pasó. Funcionó con 48 cortes de 2026, pero esas fechas ya estaban en el entrenamiento: la ruta tiene que dejarlas fuera. La comparación justa de 2026, entrenando hasta 2025, da 0,283 para el modelo y 0,308 para el último mes.

**6. Un tablero servido por la propia API** (`/tablero`) no necesita CORS, y muestra bien la predicción y los errores a 375 px.

**7. FastAPI ya recomienda otra forma de cargar al arrancar,** `Depends(…, scope="lifespan")`, pero solo existe desde la 0.166 y el curso fija la 0.165.2.

## Decisiones que necesita el docente

### C13-A (D10-c) · ¿Con qué caso y qué modelo?
- **Recomendado:** `trm-api` `cap-13`, con una regresión lineal que predice la volatilidad de las próximas cinco observaciones. Es estadística que el estudiante conoce, se puede revisar a mano y le gana a las referencias. El bosque aparece solo para comparar.
- **Alternativa:** clasificar si vendrá un «movimiento grande» con una logística. Se parece más al ejemplo actual, pero exige fijar un umbral y explicar probabilidades calibradas.

### C13-B · ¿Con qué eje?
- **Recomendado:** la pregunta «¿cómo sabes que lo que responde el servicio es lo que aprendió el modelo, y que todavía sirve?». El recorrido:
  1. qué se predice y contra qué se compara;
  2. entrenar respetando el tiempo;
  3. guardar: el archivo y su ficha;
  4. cargar una vez, y negarse a arrancar si algo no coincide;
  5. predecir: las mismas variables al entrenar y al servir;
  6. registrar y evaluar después;
  7. el costo en la imagen y el despliegue;
  8. el tablero.
- **Alternativa:** el temario actual (ciclo, Singleton, Docker, mini-proyecto), corregido sobre `trm-api`.

### C13-C · ¿joblib o los cuatro números?
- **Recomendado:** joblib y scikit-learn en el servicio, como piden el syllabus y el criterio 11. Un recuadro muestra la alternativa, los coeficientes en JSON, y lo que ahorra. La lección es que el costo no está en el modelo sino en lo que hace falta para leerlo.
- **Alternativa:** servir con los coeficientes y dejar scikit-learn solo para entrenar. La imagen no crece, pero no se practica lo que pide el syllabus.

### C13-D · ¿Dónde vive el modelo?
- **Recomendado:** en git y dentro de la imagen: `artefactos/volatilidad-1.joblib` y su ficha `.json` (versión, datos con su hash, versiones de las bibliotecas, errores de la validación, hash del archivo y un caso con su respuesta). Pesa menos de 2 KB y cada cambio queda en un PR. Se dice cuándo deja de servir: archivos grandes.
- **Alternativa:** entrenar al construir la imagen. No hay archivo que versionar, pero cada construcción puede dar un modelo distinto sin que nadie lo revise.

### C13-E · ¿Qué se comprueba al arrancar?
- **Recomendado:** tres cosas, y si una falla el servicio no arranca: el hash del archivo, la versión de scikit-learn (su aviso se vuelve error) y el caso de la ficha. En Render, el despliegue anterior sigue atendiendo, como mostró el 12.
- **Alternativa:** arrancar y responder 503 en `/predict`. El resto del servicio sigue, pero el fallo pasa más inadvertido.

### C13-F · ¿Qué recibe `POST /predict`?
- **Recomendado:** una fecha de corte opcional. El servicio calcula las variables desde la serie con la misma función que usa `train.py`. Responde la volatilidad, la referencia del último mes, la versión del modelo y hasta dónde llegan los datos.
- **Alternativa:** que el cliente mande las tres variables. Es más simple, pero cada cliente las calcularía a su manera y el modelo contestaría a valores absurdos sin avisar.

### C13-G · ¿Cómo se sabe si dejó de acertar?
- **Recomendado:** cada predicción va a `registro_prediccion`, y `GET /predicciones/evaluacion` compara las que ya se cumplieron con lo que pasó, junto a la referencia. Solo cuenta los cortes posteriores al entrenamiento. Se reentrena con una regla escrita de antemano, no por calendario. La duración de cada predicción se registra con un decorador, como pide el criterio 11.
- **Alternativa:** solo guardar, y dejar la comparación como reto.

### C13-H · ¿Y el tablero?
- **Recomendado:** una página servida por la propia API en `/tablero`: sin CORS y sin otro servicio. Muestra la predicción, la referencia, los errores y el aviso de que el servicio está despertando. CORS queda en una subsección para quien lo publique aparte. Se dice qué nivel del criterio 14 alcanza una página así y qué falta para el máximo.
- **Alternativa:** un archivo aparte con CORS, como hoy.

### C13-I · ¿Se nombra el Singleton?
- **Recomendado:** sí, porque lo piden el syllabus, el proyecto y la sustentación. Se explica que `trm-api` ya lo usa: la configuración y el motor desde el 8 y el 9, y ahora el modelo. Se quita la clase con cerrojo y se relaciona la versión del proyecto (`__new__`) con esta.
- **Alternativa:** dejar las tres variantes actuales.

### C13-J · ¿Se publica y se despliega `cap-13`?
- **Recomendado:** sí, en el mismo repositorio y el mismo servicio de Render, por un pull request con la CI en verde. Así las cifras de arranque y memoria son de Render. Cada paso se confirma contigo. La base gratuita vence el 2027-01-15.
- **Alternativa:** solo evidencia local.

### C13-K · ¿Evaluación y ejercicios?
- **Recomendado:**
  - E1–E8 con entregable, y un reto: el criterio 11 en miniatura sobre el proyecto propio;
  - un quiz de 5, donde ninguna respuesta correcta es la única más larga;
  - 7 preguntas de sustentación, al vault;
  - un cierre del curso: qué quedó construido del 1 al 13 y qué sigue en los talleres 14 y 15.
- **Alternativa:** los ejercicios actuales, corregidos.

### C13-L · ¿Qué fuentes? (tanda 14 en Zotero)
Todas con identificador verificado; nada de memoria:
- **scikit-learn:** validación temporal y fuga de datos;
- **joblib:** persistencia, con su advertencia de seguridad;
- **Hyndman y Athanasopoulos,** *Forecasting: Principles and Practice*: referencias simples y validación con origen móvil (libre en línea);
- **Corsi, Audrino y Renò,** capítulo sobre el modelo de volatilidad con varios horizontes (versión en acceso abierto del repositorio de City, University of London);
- **Sculley et al. (2015),** deuda técnica en sistemas de aprendizaje automático (acceso abierto en NeurIPS);
- **Banco de la República:** el paso a la flotación en septiembre de 1999;
- **MDN:** mismo origen y CORS; **FastAPI:** CORS y archivos estáticos;
- **skops:** persistencia.

Ya están en Zotero: `sklearn-doc-persistence`, `pedregosa2011scikitlearn`, `python-doc-pickle`, `fastapi-doc-lifespan`, `fastapi-doc-testing-lifespan`, `starlette-doc`, `sfc-trm-datos`, las de Render y las de Docker.

El artículo original del modelo (Corsi, 2009) queda fuera: la versión publicada no está en acceso abierto y, por D04, no respalda afirmaciones.

## Fases

### Fase 1 · Fuentes
- Tanda 14, con un verificador de metadatos antes de importar.

### Fase 2 · `trm-api` `cap-13`
- `train.py`, el módulo del modelo, el artefacto y su ficha, la ruta, la evaluación, el tablero y las pruebas: el modelo real, un archivo alterado, otra versión, cortes inválidos y la evaluación.
- scikit-learn y joblib en `requirements.txt` y en el lock. La CI, sin cambios de estructura. Al prototipo le faltan dos cosas para pasarla: mypy marca dos importaciones sin tipos, y la cobertura baja a 91 % porque la ruta nueva todavía no tiene pruebas (el umbral es 95).
- README y `DISENO.md` al día. La suite, en local y en la imagen. Etiqueta `cap-13`.

### Fase 3 · Publicar y desplegar (si se aprueba C13-J)
- Pull request, CI y despliegue, cada paso con tu confirmación. Se guardan con fecha los tiempos, la memoria y los registros.

### Fase 4 · Qué se predice, validación y artefacto
### Fase 5 · Carga, predicción, registro y evaluación
### Fase 6 · Imagen, despliegue y tablero

### Fase 7 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - el ciclo completo, con la vuelta: predecir, registrar, comparar, reentrenar;
  - el error por año del modelo y de la referencia;
  - qué agregó el modelo a la imagen.
- E1–E8, el reto, el quiz y las preguntas al vault.

### Fase 8 · Ajustes en otros capítulos
- Solo si lo construido contradice lo que adelantan el 8, el 9, el 10 o el 12.

### Fase 9 · Cierre
- Las citas pasan por la cadena del 12: notas, verificador, segunda lectura, registro y verificadores. Una lectura técnica aparte compara el texto con el código.
- El navegador a 375 px. Los commits. Con el 13 quedan reescritos los trece capítulos: propongo cerrar con una lista de lo que falta para fusionar la PR 14.

## Fuera de este capítulo
- **El proyecto integrador.** Cambiarlo es tocar la evaluación, y lo decides tú. Propongo revisar:
  - «scikit-learn + joblib agrega ~30 MB a la imagen»: a `trm-api` le agrega 218;
  - «imagen final < 200 MB»: decir cómo se mide. Con scikit-learn solo cabe comprimida. Pendiente desde el 11;
  - `model_version` fija en el código, sin relación con el archivo;
  - `datetime.utcnow`, obsoleta en Python.
- **PyTorch, ONNX y GPU:** una frase con su enlace.
- **GARCH:** es del proyecto y de Teoría del Riesgo.
- **La presentación del 13:** no existe todavía; se hace después, si la quieres.

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas y lectura técnica: agentes en contexto limpio.
- Metadatos de la tanda 14: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; tiempos y registros, congelados en archivos y con fecha.
- **El modelo:** ninguna cifra de error sale de datos que el modelo haya visto, y siempre va junto a la referencia.
- **El tablero:** comprobado en un navegador, con una predicción correcta y con cada error.
- **Docker:** solo se borra lo creado aquí.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído.
- **Afirmaciones:** las de la línea base quedan en un estado final.
- **Criterios 11 y 14 del proyecto:** cada cosa que piden tiene dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
