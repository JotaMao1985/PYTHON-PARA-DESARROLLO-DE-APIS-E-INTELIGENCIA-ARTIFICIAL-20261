/* ============================================================
   CONSTRUCTOR IA DE CLASES — componente propio del módulo 3

   Se copia del heredado casi literal. Lo que cambia, y por qué:

   · **El marco.** En el heredado vivía en un panel lateral fijo de 384 px
     (`flex flex-col h-full` dentro de un `w-96`), y en LP-CORE la sección es
     una columna: `h-full` lo dejaría de altura cero y `flex-1 overflow-y-auto`
     le pondría un scroll dentro del scroll. Pasa a ser una tarjeta con su
     borde, que es lo que es cuando no hay panel donde meterla.
   · **`Icons.Sparkles`.** El objeto `Icons` de LP-CORE no lo trae —son
     diecisiete y ninguno es ése—, y `renderIcon` devuelve `null` en silencio
     para un nombre que no conoce. Se usa el icono de Font Awesome, que la
     plantilla ya carga y que este mismo componente usa para todo lo demás.
   · **`lang="python"`.** El `CodeBlock` del heredado sólo aceptaba `title` y
     `code`; el de LP-CORE resalta según `lang`, y sin declararlo cae en
     `pseudo`, que es la gramática de Lógica de Programación.
   · **`not-prose`.** `.prose-lp` estiliza `label`, `input` y `select` para
     texto corrido; aquí son controles de formulario.

   Lo que NO cambia: la clave viaja en la cabecera `x-goog-api-key` y no en la
   URL, que es la regla que este mismo módulo enseña más abajo. Y no se guarda
   en `localStorage`: sólo el modelo elegido.
============================================================ */

/* Los modelos caducan, y ésa fue la avería: `gemini-2.0-flash` se apagó el 1 de
   junio de 2026 y los `gemini-1.5-*` ya no existen, así que tres de las cuatro
   opciones que ofrecía esta lista devolvían 404.

   Los cuatro de abajo se probaron uno por uno contra la API el 13 de agosto de
   2026 con una clave del plan gratuito, que es la que va a tener el estudiante.
   No basta con que el modelo salga en el catálogo: `gemini-2.5-pro` y
   `gemini-2.5-flash-lite` siguen listados y contestan «no longer available to
   new users», y los `pro` de la familia 3 contestan 429 —el plan gratuito no
   tiene cuota para ellos—. Por eso aquí no hay ninguna opción «pro»: sería
   ofrecerle al curso un botón que no puede pulsar.
   Antes de cada semestre: repetir la prueba, no mirar sólo la documentación.

   `pensamiento` es lo que se manda en `generationConfig.thinkingConfig` para
   que el modelo no gaste medio minuto razonando antes de escribir una clase de
   veinte líneas. La forma NO es la misma en las dos familias —los 3.x usan
   `thinkingLevel`, los 2.5 el `thinkingBudget` en tokens— y cruzarlas es un
   400. Por eso viaja junto al `id`: es una propiedad del modelo, no de la app. */
const MODELOS_GEMINI = [
    { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash (recomendado)', pensamiento: { thinkingLevel: 'low' } },
    { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash (equilibrado)', pensamiento: { thinkingLevel: 'low' } },
    { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite (el más rápido)', pensamiento: { thinkingLevel: 'low' } },
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (estable)', pensamiento: { thinkingBudget: 0 } }
];
const MODELO_POR_DEFECTO = MODELOS_GEMINI[0].id;

/* Un error de la API dice mucho en su código de estado, y el mensaje que Google
   manda está en inglés y habla de `projects` y `credentials`. Se traduce a lo
   que el estudiante puede hacer al respecto, que es el único dato que le sirve.
   El texto original se conserva al final: sin él no hay forma de depurar. */
const mensajeDeError = (status, detalle, modelo) => {
    if (status === 400 && /api.?key/i.test(detalle)) {
        return `La API Key no es válida. Revisa que la copiaste completa desde aistudio.google.com/apikey, sin espacios al principio ni al final.`;
    }
    if (status === 403) {
        return `La API Key existe pero no tiene permiso para usar la API de Gemini. Genera una nueva en aistudio.google.com/apikey. (${detalle})`;
    }
    if (status === 404) {
        return `El modelo «${modelo}» ya no está disponible. Elige otro en la lista de arriba. (${detalle})`;
    }
    if (status === 429) {
        return `⏳ Cuota excedida para ${modelo}. Espera ~30 s y reintenta, o selecciona otro modelo.`;
    }
    if (status >= 500) {
        return `El servidor de Gemini falló (HTTP ${status}). No es culpa tuya: reintenta en un minuto.`;
    }
    return `Error al consultar Gemini (HTTP ${status}): ${detalle}`;
};

/* Un 200 sin texto no es un éxito. Las tres causas, en orden de frecuencia:
   el filtro de seguridad bloqueó la petición antes de generar nada
   (`promptFeedback.blockReason`), la bloqueó después de generarla
   (`finishReason: SAFETY`), o el modelo se quedó sin tokens (`MAX_TOKENS`). */
const mensajeDeRespuestaVacia = (data, candidato) => {
    const bloqueoPrevio = data?.promptFeedback?.blockReason;
    if (bloqueoPrevio) {
        return `Gemini rechazó el concepto por su filtro de contenido (${bloqueoPrevio}). Prueba con otro concepto.`;
    }
    const razon = candidato?.finishReason;
    if (razon === 'SAFETY' || razon === 'PROHIBITED_CONTENT') {
        return `Gemini bloqueó la respuesta por su filtro de contenido (${razon}). Prueba con otro concepto.`;
    }
    if (razon === 'MAX_TOKENS') {
        return `La respuesta se cortó por longitud antes de escribir el código. Reintenta, o elige un concepto más concreto.`;
    }
    return `Gemini respondió sin código${razon ? ` (${razon})` : ''}. Reintenta en unos segundos.`;
};

const AIClassBuilder = () => {
    const [concept, setConcept] = useState('');
    const [apiKey, setApiKey] = useState('');
    // El modelo elegido se recuerda, y por eso hay que validarlo al leerlo:
    // quien probara «Gemini 2.0 Flash» el semestre pasado se quedó con ese id
    // grabado, y desde que Google lo apagó el constructor le contestaba 404 en
    // cada intento —para siempre, porque el valor muerto seguía en el disco—.
    const [model, setModel] = useState(() => {
        const guardado = localStorage.getItem('gemini_model');
        return MODELOS_GEMINI.some(m => m.id === guardado) ? guardado : MODELO_POR_DEFECTO;
    });
    const [showKey, setShowKey] = useState(false);
    const [generatedCode, setGeneratedCode] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const saveModel = (m) => {
        setModel(m);
        localStorage.setItem('gemini_model', m);
    };

    const generateClass = async () => {
        if (!apiKey.trim()) { setError('Por favor ingresa tu API Key de Gemini.'); return; }
        if (!concept.trim()) { setError('Por favor escribe un concepto.'); return; }
        setLoading(true); setError(null); setGeneratedCode(null);

        const systemInstruction = "Eres un profesor de Python para estudiantes universitarios de estadística en la Universidad Santo Tomás (Colombia). Genera SOLO código Python puro. No uses bloques markdown (no uses ```). No agregues explicaciones fuera del código.";

        const userPrompt = `Genera una clase Python para el concepto: "${concept.trim()}".\nLa clase debe incluir:\n- Un docstring descriptivo\n- Un constructor __init__ con atributos relevantes (al menos 3)\n- Al menos 2 métodos útiles con docstrings\n- Comentarios explicativos en español\n- Un ejemplo de uso al final (como código, no como comentario)`;

        // La clave NO va en la URL. Una URL se escribe en el historial del
        // navegador, en los logs de cualquier proxy y en la cabecera Referer;
        // una cabecera de petición, no. Es la misma regla que este módulo
        // enseña más abajo («nunca escribas tu API Key en el código») y que
        // el módulo 2 explica una semana antes. La API de Gemini admite las
        // dos formas: se usa la buena.
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

        const elegido = MODELOS_GEMINI.find(m => m.id === model);
        const payload = {
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemInstruction }] },
            generationConfig: elegido?.pensamiento ? { thinkingConfig: elegido.pensamiento } : {}
        };

        // Sólo se reintenta lo que puede salir distinto la segunda vez: la
        // cuota (429) y una caída del servidor (5xx). Una clave inválida o un
        // modelo que no existe van a fallar igual tres veces; reintentarlos
        // sólo hacía que el estudiante mirara girar la ruedita tres segundos
        // antes de leer el error.
        const esReintentable = (status) => status === 429 || status >= 500;

        for (let intento = 0; intento < 3; intento++) {
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': apiKey.trim()
                    },
                    body: JSON.stringify(payload)
                });

                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    const detalle = errData?.error?.message || `Error HTTP ${res.status}`;
                    if (esReintentable(res.status) && intento < 2) {
                        await new Promise(r => setTimeout(r, 1000 * Math.pow(2, intento)));
                        continue;
                    }
                    setError(mensajeDeError(res.status, detalle, model));
                    setLoading(false);
                    return;
                }

                const data = await res.json();
                const candidato = data?.candidates?.[0];

                // `parts[0].text` no basta. La respuesta puede traer varias
                // partes, y con los modelos que piensan la primera puede ser el
                // resumen del razonamiento (`thought: true`) y no el código.
                const partes = candidato?.content?.parts || [];
                let code = partes.filter(p => p.text && !p.thought).map(p => p.text).join('');

                // Y puede no traer texto ninguno: si el filtro de seguridad
                // bloqueó la petición, la respuesta es un 200 con `parts`
                // vacío. El código anterior lo guardaba como cadena vacía, que
                // es falsa, así que la tarjeta volvía al estado inicial —el
                // botón parecía no hacer nada—. Ahora se dice qué pasó.
                if (!code.trim()) {
                    setError(mensajeDeRespuestaVacia(data, candidato));
                    setLoading(false);
                    return;
                }

                // Se pidió código puro, pero el modelo a veces lo envuelve en
                // un bloque markdown igual. Si hay valla, se toma lo de dentro;
                // el regex anterior sólo servía si empezaba exactamente por
                // ```python en el primer carácter.
                const cercado = code.match(/```[a-zA-Z]*\s*\n([\s\S]*?)```/);
                if (cercado) code = cercado[1];

                setGeneratedCode(code.trim());
                setLoading(false);
                return;
            } catch (e) {
                // Aquí sólo caen los fallos de red: sin conexión, DNS, CORS.
                console.error(`Intento ${intento + 1}:`, e);
                if (intento === 2) {
                    setError(`No se pudo conectar con la API de Gemini (${e.message}). Revisa tu conexión a internet.`);
                } else {
                    await new Promise(r => setTimeout(r, 1000 * Math.pow(2, intento)));
                }
            }
        }
        setLoading(false);
    };

    return (
        <div className="my-6 rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden not-prose">
            <div className="p-6 border-b border-gray-200 space-y-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2" style={{ margin: 0 }}>
                    <i className="fas fa-wand-magic-sparkles text-secondary"></i> Constructor IA de Clases
                </h3>

                {/* API Key */}
                <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">API Key de Gemini</label>
                    <div className="flex gap-2">
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            className="flex-1 font-mono text-xs p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary focus:border-secondary outline-none"
                            placeholder="Ingresa tu API Key de Gemini..."
                        />
                        <button
                            onClick={() => setShowKey(prev => !prev)}
                            className="px-3 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-50 text-xs transition-colors"
                        >
                            <i className={`fas ${showKey ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1" style={{ margin: '0.25rem 0 0 0' }}>No se guarda. Ingresa tu clave en cada sesión.</p>
                </div>

                {/* Modelo */}
                <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Modelo</label>
                    <select
                        value={model}
                        onChange={(e) => saveModel(e.target.value)}
                        className="w-full text-sm p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary focus:border-secondary outline-none bg-white transition-all"
                    >
                        {MODELOS_GEMINI.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>
                </div>

                {/* Concepto */}
                <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Concepto</label>
                    <input
                        type="text"
                        value={concept}
                        onChange={(e) => setConcept(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && generateClass()}
                        className="w-full text-sm p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-secondary focus:border-secondary outline-none transition-all"
                        placeholder="Ej: Banco, Vehículo, Hospital, Estudiante..."
                    />
                </div>

                {/* Botón */}
                <button
                    onClick={generateClass}
                    disabled={loading}
                    className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 lp-gradient"
                >
                    {loading ? (
                        <><i className="fas fa-spinner fa-spin"></i> Generando...</>
                    ) : (
                        <><i className="fas fa-wand-magic-sparkles"></i> Generar Clase Python</>
                    )}
                </button>
            </div>

            {/* Resultados */}
            <div className="p-6 space-y-4">
                {error && (
                    <div className="p-4 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                        <i className="fas fa-exclamation-circle mr-2"></i>{error}
                    </div>
                )}

                {generatedCode && (
                    <div className="animate-fade-in">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-primary uppercase">Clase Generada</span>
                        </div>
                        <CodeBlock lang="python" code={generatedCode} />
                    </div>
                )}

                {!generatedCode && !error && !loading && (
                    <div className="text-center py-10 text-gray-400">
                        <i className="fas fa-wand-magic-sparkles text-4xl opacity-30"></i>
                        <p className="text-sm mt-4">Escribe un concepto y presiona<br /><strong>«Generar Clase Python»</strong></p>
                    </div>
                )}
            </div>
        </div>
    );
};

/* ============================================================
   CAPÍTULO 3 — secciones propias, reescritas a mano (2026-12-07)

   Salen del plan PLAN_TAREA_CAPITULO_03_CONTENIDO.md (C3-A a C3-I, aprobado
   por el docente el 2026-12-07) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (pydantic 2.14.4, numpy 2.5) el 2026-12-07 sobre la muestra congelada de
      noviembre de 2026 (trm-api, etiqueta cap-03), sin red.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/03.yaml.
    · Tuteo (C1-H). El componente AIClassBuilder de arriba no cambia.
   ============================================================ */

const CODIGO_GANCHO = `# Así quedó la semana 2: funciones que se pasan una lista de mano en mano.
registros = [a_registro(f) for f in pedir_trm(desde, hasta)]
rend = rendimientos([r["valor"] for r in registros])
# ¿De qué fechas era esta lista? ¿Ya estaba ordenada? ¿Quién la validó?
# La lista no lo sabe: es solo una lista.`;

const CODIGO_OBSERVACION = `from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class ObservacionTRM:
    """Una fila de la TRM: un valor vigente entre dos fechas (inclusive)."""
    valor: float
    desde: date
    hasta: date`;

const CODIGO_USAR_OBSERVACION = `from datetime import date
from serie import ObservacionTRM

a = ObservacionTRM(valor=3182.99, desde=date(2026, 10, 31), hasta=date(2026, 11, 3))
b = ObservacionTRM(valor=3182.99, desde=date(2026, 10, 31), hasta=date(2026, 11, 3))
print(a)
print(a == b, a is b)
try:
    a.valor = 0.0
except Exception as error:
    print(type(error).__name__ + ":", error)

rara = ObservacionTRM(valor="tres mil", desde="ayer", hasta=None)
print(rara)`;

const SALIDA_USAR_OBSERVACION = `ObservacionTRM(valor=3182.99, desde=datetime.date(2026, 10, 31), hasta=datetime.date(2026, 11, 3))
True False
FrozenInstanceError: cannot assign to field 'valor'
ObservacionTRM(valor='tres mil', desde='ayer', hasta=None)`;

const CODIGO_SERIE = `import math
import statistics
from collections.abc import Iterator


class SerieTRM:
    """Una serie de observaciones de la TRM, ordenada por su fecha de inicio."""

    def __init__(self, observaciones: list[ObservacionTRM]) -> None:
        self._observaciones = sorted(observaciones, key=lambda o: o.desde)

    def __repr__(self) -> str:
        # No se puede escribir como una expresión que la recree, así que va entre < >.
        if not self._observaciones:
            return "<SerieTRM vacía>"
        primera, ultima = self._observaciones[0], self._observaciones[-1]
        n = len(self)
        return f"<SerieTRM: {n} {'observación' if n == 1 else 'observaciones'}, {primera.desde} a {ultima.hasta}>"

    def __len__(self) -> int:
        return len(self._observaciones)

    def __iter__(self) -> Iterator[ObservacionTRM]:
        return iter(self._observaciones)

    def __getitem__(self, clave: int | slice) -> "ObservacionTRM | SerieTRM":
        """serie[i] es una observación; serie[desde:hasta] es la serie vigente entre dos fechas."""
        if isinstance(clave, slice):
            desde, hasta = clave.start, clave.stop
            return SerieTRM([
                o for o in self._observaciones
                if (desde is None or o.hasta >= desde) and (hasta is None or o.desde <= hasta)
            ])
        return self._observaciones[clave]

    def valores(self) -> list[float]:
        return [o.valor for o in self._observaciones]

    def rendimientos(self, logaritmicos: bool = False) -> list[float]:
        """Rendimientos entre observaciones consecutivas (no entre días: ver el capítulo 7)."""
        v = self.valores()
        if logaritmicos:
            return [math.log(b / a) for a, b in zip(v, v[1:])]
        return [b / a - 1 for a, b in zip(v, v[1:])]

    def volatilidad(self, ventana: int) -> list[float]:
        """Desviación estándar muestral móvil de los rendimientos logarítmicos."""
        r = self.rendimientos(logaritmicos=True)
        if not 2 <= ventana <= len(r):
            raise ValueError(f"la ventana debe estar entre 2 y {len(r)}; llegó {ventana}")
        return [statistics.stdev(r[i - ventana:i]) for i in range(ventana, len(r) + 1)]`;

const CODIGO_USAR_SERIE = `from datetime import date
from fuentes import FuenteMuestra, construir_serie

noviembre = construir_serie(FuenteMuestra("trm_2026_11.json"), date(2026, 11, 1), date(2026, 11, 30))
print(noviembre)
print(len(noviembre))
for obs in noviembre[date(2026, 11, 26):date(2026, 11, 30)]:
    print(obs.desde, obs.hasta, obs.valor)
print(noviembre[0].valor, noviembre[-1].valor)`;

const SALIDA_USAR_SERIE = `<SerieTRM: 17 observaciones, 2026-10-31 a 2026-11-30>
17
2026-11-26 2026-11-27 3630.89
2026-11-28 2026-11-30 3498.46
3182.99 3498.46`;

const CODIGO_RENDIMIENTOS = `import math
from datetime import date
from fuentes import FuenteMuestra, construir_serie

noviembre = construir_serie(FuenteMuestra("trm_2026_11.json"), date(2026, 11, 1), date(2026, 11, 30))
simples = noviembre.rendimientos()
logs = noviembre.rendimientos(logaritmicos=True)
print([round(r, 4) for r in simples[:3]])
print([round(r, 4) for r in logs[:3]])
print(round(sum(logs), 6), round(math.log(noviembre[-1].valor / noviembre[0].valor), 6))
print([round(v, 4) for v in noviembre.volatilidad(5)])`;

const SALIDA_RENDIMIENTOS = `[0.0165, -0.0045, 0.0022]
[0.0164, -0.0045, 0.0022]
0.094502 0.094502
[0.008, 0.0057, 0.0038, 0.0035, 0.0049, 0.004, 0.0111, 0.0109, 0.0105, 0.0087, 0.0072, 0.0241]`;

const CODIGO_FUENTES = `"""Fuentes de la TRM intercambiables: la API real y la muestra congelada."""
import json
import pathlib
from abc import ABC, abstractmethod
from datetime import date

import fuente
from serie import ObservacionTRM, SerieTRM


class FuenteTRM(ABC):
    """Lo que toda fuente de la TRM sabe hacer: dar las filas vigentes entre dos fechas."""

    @abstractmethod
    def pedir(self, desde: date, hasta: date) -> list[dict]:
        """Filas tal como llegan de la API (texto)."""


class FuenteDatosGov(FuenteTRM):
    """La API de datos.gov.co (capítulo 2)."""

    def __init__(self, timeout: float = 10.0) -> None:
        self.timeout = timeout

    def pedir(self, desde: date, hasta: date) -> list[dict]:
        return fuente.pedir_trm(desde, hasta, timeout=self.timeout)


class FuenteMuestra(FuenteTRM):
    """Una respuesta guardada en un archivo: para clase sin conexión y para las pruebas."""

    def __init__(self, ruta: str | pathlib.Path) -> None:
        self.ruta = pathlib.Path(ruta)

    def pedir(self, desde: date, hasta: date) -> list[dict]:
        filas = json.loads(self.ruta.read_text(encoding="utf-8"))
        return [f for f in filas
                if f["vigenciahasta"][:10] >= desde.isoformat() and f["vigenciadesde"][:10] <= hasta.isoformat()]


def construir_serie(origen, desde: date, hasta: date) -> SerieTRM:
    """Pide las filas a cualquier objeto que tenga .pedir(desde, hasta) y arma la serie."""
    return SerieTRM([ObservacionTRM(**fuente.a_registro(f)) for f in origen.pedir(desde, hasta)])`;

const CODIGO_USAR_FUENTES = `from datetime import date
from fuentes import FuenteDatosGov, FuenteMuestra, FuenteTRM, construir_serie

try:
    FuenteTRM()
except TypeError as error:
    print("TypeError:", error)

for origen in (FuenteMuestra("trm_2026_11.json"), FuenteDatosGov()):
    serie = construir_serie(origen, date(2026, 11, 1), date(2026, 11, 30))
    print(type(origen).__name__, serie)


class FuenteFija:                      # no hereda de nada
    def pedir(self, desde, hasta):
        return [{"valor": "3000", "vigenciadesde": "2026-11-02T00:00:00.000",
                 "vigenciahasta": "2026-11-02T00:00:00.000"}]


print(construir_serie(FuenteFija(), date(2026, 11, 1), date(2026, 11, 30)))`;

const SALIDA_USAR_FUENTES = `TypeError: Can't instantiate abstract class FuenteTRM without an implementation for abstract method 'pedir'
FuenteMuestra <SerieTRM: 17 observaciones, 2026-10-31 a 2026-11-30>
FuenteDatosGov <SerieTRM: 17 observaciones, 2026-10-31 a 2026-11-30>
<SerieTRM: 1 observación, 2026-11-02 a 2026-11-02>`;

const CODIGO_SUPER = `class Fuente:
    def __init__(self):
        print("1. Fuente.__init__")
        self.peticiones = 0


class FuenteConTimeout(Fuente):
    def __init__(self, timeout):
        print("2. FuenteConTimeout.__init__ empieza")
        super().__init__()
        self.timeout = timeout
        print("3. FuenteConTimeout.__init__ termina")


f = FuenteConTimeout(10)
print(f.peticiones, f.timeout)`;

const CODIGO_DDOF = `import statistics
import numpy as np

datos = [3182.99, 3235.59, 3221.19, 3228.26, 3237.83]
print(round(statistics.pvariance(datos), 2), round(statistics.variance(datos), 2))
print(round(np.var(datos), 2), round(np.var(datos, ddof=1), 2))`;

const SALIDA_DDOF = `398.69 498.37
398.69 498.37`;

const CODIGO_PYDANTIC = `from datetime import date
from pydantic import BaseModel, ValidationError


class ObservacionTRM(BaseModel):
    valor: float
    desde: date
    hasta: date


print(ObservacionTRM(valor="3182.99", desde="2026-10-31", hasta="2026-11-03"))
try:
    ObservacionTRM(valor="tres mil", desde="ayer", hasta=None)
except ValidationError as error:
    print(error.error_count(), "errores:", [e["type"] for e in error.errors()])`;

const SALIDA_PYDANTIC = `valor=3182.99 desde=datetime.date(2026, 10, 31) hasta=datetime.date(2026, 11, 3)
3 errores: ['float_parsing', 'date_from_datetime_parsing', 'date_type']`;

const CODIGO_GEMINI = `from google import genai
from google.genai import errors
import os
import re
import sys
import time

from dotenv import load_dotenv
load_dotenv()

INSTRUCCION = (
    "Eres un profesor de Python para estudiantes "
    "de estadística en la Universidad Santo Tomás. "
    "Genera SOLO código Python puro, sin markdown."
)

class ErrorDeGeneracion(RuntimeError):
    """La generación falló.

    Se LANZA en vez de devolver el texto del error como si fuera código: quien
    llama no puede confundir un fallo con una clase generada.
    """

class GeneradorClases:
    """
    Genera clases Python usando la API de Google Gemini.
    Encapsula la configuración, el prompt y la comunicación con la IA.
    """

    # Sólo se reintenta lo que puede salir distinto la segunda vez: la cuota
    # (429) y una caída del servidor (5xx). Una clave inválida o un modelo que
    # no existe van a fallar igual las tres veces, y reintentarlos sólo hace
    # esperar al estudiante siete segundos antes de leer el error.
    REINTENTABLES = (429, 500, 502, 503, 504)

    def __init__(self, modelo="gemini-3.6-flash", intentos_max=3):
        # Leer la API Key de variable de entorno (seguro)
        api_key = os.environ.get("GEMINI_API_KEY")

        if not api_key:
            raise ValueError(
                "No se encontró GEMINI_API_KEY. "
                "Configúrala con: export GEMINI_API_KEY='tu_clave'"
            )

        # El cliente es el objeto que habla con Google. Se crea UNA sola vez y
        # queda como atributo para reutilizarlo en cada llamada.
        self.cliente = genai.Client(api_key=api_key)

        # A diferencia de la librería antigua, el modelo NO se fija al construir:
        # se elige en cada petición. Por eso se guarda como atributo y no como
        # parte del cliente —cambiar de modelo no obliga a rehacer la conexión—.
        self.modelo = modelo
        self.intentos_max = intentos_max

    def generar(self, concepto):
        """Genera una clase Python para el concepto dado."""
        prompt = f"""Genera una clase Python para: "{concepto}".
Incluye:
- Docstring descriptivo
- Constructor __init__ con al menos 3 atributos
- Al menos 2 métodos útiles con docstrings
- Comentarios en español
- Ejemplo de uso al final"""

        # Reintentos con backoff exponencial, sólo para lo reintentable
        for intento in range(self.intentos_max):
            try:
                interaccion = self.cliente.interactions.create(
                    model=self.modelo,
                    system_instruction=INSTRUCCION,
                    input=prompt,
                    # El modelo razona antes de responder. Para una clase de
                    # veinte líneas "low" sobra, y ahorra segundos y tokens.
                    generation_config={"thinking_level": "low"},
                )
            except errors.APIError as e:
                codigo_http = getattr(e, "code", None)
                if codigo_http in self.REINTENTABLES and intento < self.intentos_max - 1:
                    espera = 2 ** intento  # 1s, 2s, 4s
                    print(f"Gemini devolvió {codigo_http}; reintento en {espera}s...")
                    time.sleep(espera)
                    continue
                raise ErrorDeGeneracion(self._explicar(codigo_http, e)) from e

            # Un 200 no garantiza texto. Si el filtro de contenido bloqueó la
            # petición, la respuesta llega sin salida; eso NO es un éxito, y
            # devolverlo como cadena vacía deja al estudiante sin saber qué pasó.
            codigo = (interaccion.output_text or "").strip()
            if not codigo:
                raise ErrorDeGeneracion(
                    f"Gemini respondió sin código (estado: {interaccion.status}). "
                    "Suele ser el filtro de contenido: prueba con otro concepto."
                )
            return self._sin_vallas(codigo)

        raise ErrorDeGeneracion(
            f"Sin respuesta de Gemini tras {self.intentos_max} intentos."
        )

    @staticmethod
    def _sin_vallas(texto):
        """Quita las vallas markdown si el modelo las puso igual.

        Se le pidió código puro, pero a veces lo envuelve. Se busca el primer
        bloque cercado en cualquier posición, no sólo al principio del texto.
        """
        cercado = re.search(r'\\x60{3}[a-zA-Z]*\\n(.*?)\\x60{3}', texto, re.S)
        return cercado.group(1).strip() if cercado else texto

    @staticmethod
    def _explicar(codigo_http, error):
        """Traduce el error de la API a algo que el estudiante pueda accionar.

        El mensaje que manda Google está en inglés y habla de \`projects\` y
        \`credentials\`; lo único que sirve es qué hacer a continuación.
        """
        if codigo_http == 400:
            return ("La API Key no es válida. Revisa que la copiaste completa "
                    "desde aistudio.google.com/apikey.")
        if codigo_http == 403:
            return "La API Key no tiene permiso para usar la API de Gemini."
        if codigo_http == 404:
            return ("Ese modelo ya no está disponible. Los modelos se retiran: "
                    "consulta ai.google.dev/gemini-api/docs/models.")
        if codigo_http == 429:
            return "Cuota excedida. Espera ~30 s y reintenta."
        return f"Error de la API de Gemini: {error}"

# --- Uso del generador ---
if __name__ == "__main__":
    concepto = input("¿Qué clase quieres generar? ")

    # El aviso de progreso va por stderr, no por stdout. Por stdout sale SÓLO
    # la clase generada, y así se puede encadenar sin que el archivo resultante
    # se llene de mensajes:
    #     python Constructor_Clases_IA.py > Cuenta.py
    print(f"\\nGenerando clase para '{concepto}'...\\n", file=sys.stderr)

    try:
        print(GeneradorClases().generar(concepto))
    except (ValueError, ErrorDeGeneracion) as e:
        # El fallo también sale por stderr, y con código de salida 1. Así el
        # estudiante —y cualquier script que llame a éste— distingue un error
        # de una clase.
        sys.exit(f"ERROR: {e}")`;

/* ------------------------------------------------------------ Figuras */

const FiguraClaseInstancias = () => {
    const inst = [
        { x: 300, v: '3182.99', d: '2026-10-31', h: '2026-11-03' },
        { x: 300, v: '3235.59', d: '2026-11-04', h: '2026-11-04' },
        { x: 300, v: '3237.83', d: '2026-11-07', h: '2026-11-09' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 640 240" className="w-full h-auto" style={{ minWidth: 540 }} role="img"
                aria-label="A la izquierda, la clase ObservacionTRM con tres campos: valor, desde y hasta. A la derecha, tres instancias de noviembre de 2026, cada una con sus propios valores. Las flechas van de la clase a cada instancia.">
                <defs>
                    <marker id="flecha-inst" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                    </marker>
                </defs>
                <rect x="10" y="60" width="200" height="110" rx="8" fill="#EDE9FE" stroke="#3D008D" />
                <text x="110" y="84" fontSize="13" textAnchor="middle" fontWeight="700" fontFamily="monospace">ObservacionTRM</text>
                <line x1="10" y1="94" x2="210" y2="94" stroke="#3D008D" />
                {['valor: float', 'desde: date', 'hasta: date'].map((c, i) => (
                    <text key={c} x="24" y={116 + i * 20} fontSize="12" fontFamily="monospace" fill="#111827">{c}</text>
                ))}
                <text x="110" y="196" fontSize="11" textAnchor="middle" fill="#4b5563">la clase: dice qué campos hay</text>
                {inst.map((o, i) => (
                    <g key={o.v}>
                        <line x1="212" y1="115" x2={o.x - 4} y2={34 + i * 72} stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-inst)" />
                        <rect x={o.x} y={10 + i * 72} width="320" height="50" rx="6" fill="#F9FAFB" stroke="#6b7280" />
                        <text x={o.x + 10} y={31 + i * 72} fontSize="11.5" fontFamily="monospace" fill="#111827">valor = {o.v}</text>
                        <text x={o.x + 10} y={49 + i * 72} fontSize="11.5" fontFamily="monospace" fill="#374151">desde = {o.d} · hasta = {o.h}</text>
                    </g>
                ))}
                <text x="460" y="232" fontSize="11" textAnchor="middle" fill="#4b5563">tres instancias: cada una con su propio estado</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Una clase y tres de sus instancias, con valores reales de la TRM de noviembre de 2026.</figcaption>
            <Fuente propia>con base en <Cita k='python-doc-tutorial-classes' loc='introducción del §9' narrativa /> y datos de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa /></Fuente>
        </figure>
    );
};

const FiguraComposicionHerencia = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 660 230" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="A la izquierda, composición: SerieTRM tiene muchas ObservacionTRM, dibujado con un rombo. A la derecha, herencia: FuenteDatosGov y FuenteMuestra son una FuenteTRM, dibujado con flechas de punta hueca hacia la base.">
            <defs>
                <marker id="hueca" markerWidth="12" markerHeight="12" refX="11" refY="6" orient="auto">
                    <path d="M0,0 L12,6 L0,12 z" fill="#ffffff" stroke="#B45309" />
                </marker>
            </defs>
            <text x="150" y="20" fontSize="13" fontWeight="700" textAnchor="middle" fill="#3D008D">Composición: «tiene»</text>
            <rect x="80" y="40" width="140" height="40" rx="6" fill="#EDE9FE" stroke="#3D008D" />
            <text x="150" y="65" fontSize="12" textAnchor="middle" fontFamily="monospace">SerieTRM</text>
            <path d="M150 80 l-7 10 l7 10 l7 -10 z" fill="#3D008D" />
            <line x1="150" y1="100" x2="150" y2="150" stroke="#3D008D" strokeWidth="1.5" />
            <text x="158" y="130" fontSize="11" fill="#3D008D">0..*</text>
            <rect x="70" y="150" width="160" height="40" rx="6" fill="#F9FAFB" stroke="#6b7280" />
            <text x="150" y="175" fontSize="12" textAnchor="middle" fontFamily="monospace">ObservacionTRM</text>
            <text x="150" y="215" fontSize="11" textAnchor="middle" fill="#4b5563">la serie guarda observaciones como atributo</text>
            <text x="490" y="20" fontSize="13" fontWeight="700" textAnchor="middle" fill="#B45309">Herencia: «es una»</text>
            <rect x="420" y="40" width="140" height="40" rx="6" fill="#FEF3C7" stroke="#B45309" />
            <text x="490" y="59" fontSize="12" textAnchor="middle" fontFamily="monospace">FuenteTRM</text>
            <text x="490" y="73" fontSize="10" textAnchor="middle" fill="#92400E">abstracta: pedir()</text>
            <rect x="340" y="150" width="140" height="40" rx="6" fill="#F9FAFB" stroke="#6b7280" />
            <text x="410" y="175" fontSize="12" textAnchor="middle" fontFamily="monospace">FuenteDatosGov</text>
            <rect x="500" y="150" width="140" height="40" rx="6" fill="#F9FAFB" stroke="#6b7280" />
            <text x="570" y="175" fontSize="12" textAnchor="middle" fontFamily="monospace">FuenteMuestra</text>
            <line x1="410" y1="150" x2="470" y2="82" stroke="#B45309" strokeWidth="1.5" markerEnd="url(#hueca)" />
            <line x1="570" y1="150" x2="510" y2="82" stroke="#B45309" strokeWidth="1.5" markerEnd="url(#hueca)" />
            <text x="490" y="215" fontSize="11" textAnchor="middle" fill="#4b5563">las dos se pueden usar donde se pide una fuente</text>
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Composición frente a herencia en <code>trm-api</code>. La serie <em>tiene</em> observaciones; cada fuente <em>es una</em> <code>FuenteTRM</code>.</figcaption>
        <Fuente propia>la herencia, con base en <Cita k='python-doc-tutorial-classes' loc='§9.5' narrativa />; la sustitución, en <Cita k='python-doc-glossary' loc='«duck-typing»' narrativa /></Fuente>
    </figure>
);

const FiguraAnotacion = () => {
    const pasos = [
        { t: '@dataclass (semana 3)', d: 'la anotación documenta; no se comprueba', c: '#F3F4F6' },
        { t: 'Pydantic (semana 4)', d: 'se comprueba y se convierte al crear el objeto', c: '#EDE9FE' },
        { t: 'FastAPI (semana 6)', d: 'se valida la petición y se documenta la API', c: '#DDD6FE' },
        { t: 'SQLAlchemy (semana 9)', d: 'escrita Mapped[float], la clase se mapea a una tabla', c: '#FEF3C7' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 640 250" className="w-full h-auto" style={{ minWidth: 540 }} role="img"
                aria-label="La misma línea valor: float pasa por cuatro herramientas. Con dataclass documenta; con Pydantic se comprueba; con FastAPI valida la petición y documenta la API; con SQLAlchemy, escrita Mapped[float], la clase se mapea a una tabla.">
                <rect x="220" y="6" width="200" height="34" rx="6" fill="#3D008D" />
                <text x="320" y="28" fontSize="14" textAnchor="middle" fill="#ffffff" fontFamily="monospace">valor: float</text>
                {pasos.map((p, i) => (
                    <g key={p.t}>
                        <line x1="320" y1="40" x2={80 + i * 160} y2="80" stroke="#6b7280" />
                        <rect x={10 + i * 160} y="80" width="140" height="120" rx="8" fill={p.c} stroke="#6b7280" />
                        <text x={80 + i * 160} y="104" fontSize="12" textAnchor="middle" fontWeight="700" fill="#111827">{p.t}</text>
                        {p.d.match(/.{1,20}(\s|$)/g).map((l, j) => (
                            <text key={j} x={80 + i * 160} y={128 + j * 16} fontSize="11" textAnchor="middle" fill="#374151">{l.trim()}</text>
                        ))}
                    </g>
                ))}
                <text x="320" y="232" fontSize="11" textAnchor="middle" fill="#4b5563">Cada herramienta hace algo distinto con la anotación; SQLAlchemy pide envolverla en Mapped.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. El camino de una anotación de tipo a lo largo del curso.</figcaption>
            <Fuente propia>con base en <Cita k='python-doc-dataclasses' loc='decorador @dataclass' narrativa />, <Cita k='fastapi-doc-body' loc='«Results»' narrativa /> y <Cita k='sqlalchemy-doc-mapping-api' loc='«DeclarativeBase»' narrativa />; lo de Pydantic, de la ejecución de la sección 6; lo de <code>Mapped</code>, de una ejecución con SQLAlchemy 2.0.59</Fuente>
        </figure>
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="Tus datos no saben quiénes son">
            <p>La semana pasada tu proyecto hizo su primera petición real y convirtió cada fila de la TRM en un registro con un <code>float</code> y dos <code>date</code>. Pero esos registros viajan como una lista suelta entre funciones, y la lista no sabe de qué fechas es, si ya está ordenada ni cómo se calculan sus rendimientos. Cada función tiene que volver a preguntarlo.</p>
            <p>Hoy le das forma: una <strong>clase</strong> para cada observación y otra para la serie entera, que guarda sus observaciones y sabe hacer cálculos con ellas. Es <code>SerieTRM</code>, la clase que prometió el final del capítulo 2. Y vas a ver por qué Pydantic, FastAPI y SQLAlchemy, las tres librerías del resto del curso, se aprenden en el idioma de las clases.</p>
        </Motivacion>

        <h3>Cómo se usa este material en la sesión</h3>
        <p>Semana 3 · sesión de 4 h · 60 min de exposición y 180 min de práctica guiada.</p>
        <table>
            <thead><tr><th>Momento</th><th>Tiempo</th><th>Qué se hace</th></tr></thead>
            <tbody>
                <tr><td>Exposición</td><td>60 min</td><td><ul>
                    <li>De funciones a clases: la observación como dataclass (sección 2)</li>
                    <li>Composición y métodos especiales: <code>SerieTRM</code> (sección 3)</li>
                    <li>Herencia y polimorfismo: fuentes intercambiables (sección 5)</li>
                    <li>Por qué esto es el cimiento del curso (sección 6)</li>
                </ul></td></tr>
                <tr><td>Práctica guiada</td><td>180 min</td><td><ul>
                    <li>El reto de la sección 7: tu proyecto en clases, con pruebas sin red</li>
                    <li>Los ejercicios de cada sección</li>
                </ul></td></tr>
                <tr><td>Material de consulta fuera de sesión</td><td>—</td><td><ul>
                    <li>La sección 4 (rendimientos y volatilidad), si no alcanza en clase</li>
                    <li>La sección 8: generar clases con Gemini, en la página y desde Python</li>
                    <li>Las lecturas de la síntesis</li>
                </ul></td></tr>
            </tbody>
        </table>
        <Fuente propia>según el syllabus del curso (60 min de exposición y 180 de práctica)</Fuente>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">El enlace al repositorio de tu proyecto con lo que pide el reto de la sección 7: tu serie como clase por composición, una fuente intercambiable y sus pruebas. El ejemplo trabajado es la etiqueta <code>cap-03</code> de <code>trm-api</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. De funciones a clases */

const ClasesSection = () => (
    <div className="prose-lp">
        <h3>El problema de la lista suelta</h3>
        <CodeBlock lang="python" code={CODIGO_GANCHO} />
        <p>Una <strong>clase</strong> junta en una sola cosa los datos y las funciones que trabajan con ellos. Crear una clase crea un tipo nuevo de objeto, y de ese tipo puedes hacer todas las <strong>instancias</strong> que quieras, cada una con su propio estado <Cita k='python-doc-tutorial-classes' loc='introducción del §9' />.</p>
        <FiguraClaseInstancias />

        <h3>La observación, como dataclass</h3>
        <p>Una observación de la TRM es puro dato: un valor y dos fechas. Para eso existe <code>@dataclass</code>, un decorador de la biblioteca estándar desde Python 3.7 <Cita k='pep0557' loc='cabecera' /> que, a partir de los campos anotados, escribe por ti métodos especiales como <code>__init__()</code> y <code>__repr__()</code> <Cita k='python-doc-dataclasses' loc='introducción' />. Este es <code>src/serie.py</code> de <code>trm-api</code>, primera parte:</p>
        <CodeBlock title="src/serie.py (primera parte)" lang="python" code={CODIGO_OBSERVACION} />
        <CodeBlock title="usar_observacion.py" lang="python" code={CODIGO_USAR_OBSERVACION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_USAR_OBSERVACION} />) }]} />
        <p>Línea por línea:</p>
        <ul>
            <li><strong><code>print(a)</code></strong> muestra el <code>__repr__</code> que escribió el decorador.</li>
            <li><strong><code>a == b</code> es <code>True</code></strong> porque el decorador también genera <code>__eq__()</code>, que compara los campos en orden <Cita k='python-doc-dataclasses' loc='parámetro «eq»' />. <code>a is b</code> es <code>False</code>: son dos objetos distintos con el mismo valor.</li>
            <li><strong><code>frozen=True</code></strong> hace que asignar a un campo lance una excepción <Cita k='python-doc-dataclasses' loc='parámetro «frozen»' />. Una observación publicada no se edita.</li>
            <li><strong>La última línea es la importante:</strong> <code>@dataclass</code> aceptó <code>"tres mil"</code> como valor y <code>"ayer"</code> como fecha sin decir nada: salvo dos casos especiales (<code>ClassVar</code> e <code>InitVar</code>), nada en el decorador examina el tipo anotado <Cita k='python-doc-dataclasses' loc='decorador @dataclass' />. Las anotaciones de tipo describen; no se comprueban. Guarda esto para la sección 6.</li>
        </ul>

        <h3>Qué hace <code>__init__</code> y qué es <code>self</code></h3>
        <p>Al escribir <code>ObservacionTRM(...)</code>, Python crea el objeto y enseguida llama a su <code>__init__()</code> con los argumentos que pasaste <Cita k='python-doc-tutorial-classes' loc='§9.3.2' />. <code>__init__</code> no crea el objeto: lo inicializa, justo después de creado <Cita k='python-doc-datamodel' loc='object.__init__' />. En cada método de instancia, el primer parámetro es el objeto mismo; se llama <code>self</code> por convención, y ese nombre no tiene ningún significado especial para Python <Cita k='python-doc-tutorial-classes' loc='§9.4' />.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Con <code>c = ObservacionTRM(3182.99, date(2026, 10, 31), date(2026, 11, 3))</code> y <code>a</code> como arriba, ¿qué imprime <code>print(a == c, len({'{'}a, c{'}'}))</code>?</>}
            opciones={[
                { texto: 'False 2', correcta: false },
                { texto: 'True 2', correcta: false },
                { texto: 'True 1', correcta: true, justificacion: 'Los campos son iguales, así que a == c es True. Una dataclass con frozen=True y eq=True también es hashable, y el conjunto guarda una sola de dos observaciones iguales. Lo comprobamos ejecutándolo.' },
                { texto: 'Un error: una dataclass no se puede meter en un conjunto', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 3. Composición y métodos especiales */

const ComposicionSection = () => (
    <div className="prose-lp">
        <h3>La serie tiene observaciones</h3>
        <p><code>SerieTRM</code> no es una observación ni hereda de ella: <strong>tiene</strong> una lista de observaciones como atributo. Eso es <strong>composición</strong>, y es la forma más común de armar objetos grandes con objetos pequeños. Este es el resto de <code>src/serie.py</code>:</p>
        <CodeBlock title="src/serie.py (segunda parte)" lang="python" code={CODIGO_SERIE} />
        <p>El guion bajo de <code>self._observaciones</code> es una convención: avisa que ese atributo es interno y que se usa a través de los métodos. <code>sorted(..., key=lambda o: o.desde)</code> ordena por la fecha de inicio; la <code>lambda</code> es una función de una línea, sin nombre, que dice por qué campo ordenar.</p>

        <h3>Los métodos especiales: que la serie se use como una colección</h3>
        <p>Los métodos con doble guion bajo no se llaman a mano. Python los llama cuando usas una operación del lenguaje sobre tu objeto:</p>
        <ul>
            <li><strong><code>len(serie)</code></strong> llama a <code>__len__</code>, que debe devolver un entero mayor o igual que cero <Cita k='python-doc-datamodel' loc='object.__len__' />.</li>
            <li><strong><code>for obs in serie</code></strong> llama a <code>__iter__</code>, que devuelve un iterador sobre los elementos del contenedor <Cita k='python-doc-datamodel' loc='object.__iter__' />.</li>
            <li><strong><code>serie[0]</code> y <code>serie[desde:hasta]</code></strong> llaman a <code>__getitem__</code>. En una secuencia, el subíndice puede ser un entero o un objeto <code>slice</code> <Cita k='python-doc-datamodel' loc='object.__getitem__' />. Aquí el <code>slice</code> se lee como un rango de fechas.</li>
            <li><strong><code>print(serie)</code></strong> usa <code>__repr__</code>. Si el texto no puede ser una expresión que recree el objeto, debe tener la forma <code>&lt;...una descripción útil...&gt;</code> <Cita k='python-doc-datamodel' loc='object.__repr__' />.</li>
        </ul>
        <CodeBlock title="usar_serie.py" lang="python" code={CODIGO_USAR_SERIE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_USAR_SERIE} />) }]} />

        <Emparejamiento
            titulo="¿Qué método especial se llama?"
            enunciado="Relaciona cada operación sobre una SerieTRM con el método que Python llama."
            lang="python"
            etiquetaIzq="Operación"
            etiquetaDer="Método"
            izquierda={['len(serie)', 'for obs in serie: ...', 'serie[date(2026, 11, 1):date(2026, 11, 15)]', 'print(serie)', 'serie[0] == serie[1]']}
            derecha={['__iter__', '__eq__ de ObservacionTRM', '__len__', '__repr__', '__getitem__ con un slice']}
            solucion={[2, 0, 4, 3, 1]}
        />

        <h3>Atributos de clase y de instancia</h3>
        <p>Un atributo que se asigna en <code>__init__</code> con <code>self.</code> es <strong>de instancia</strong>: cada objeto tiene el suyo. Uno que se escribe en el cuerpo de la clase, fuera de los métodos, es <strong>de clase</strong>: lo comparten todas las instancias <Cita k='python-doc-tutorial-classes' loc='§9.3.5' />. Si a una instancia le asignas un atributo con el mismo nombre, el suyo tapa al de la clase, porque la búsqueda de atributos empieza por la instancia <Cita k='python-doc-tutorial-classes' loc='§9.4' />.</p>

        <DetectaError
            titulo="Diagnostica la serie"
            enunciado={<>Cada serie debía guardar solo sus valores, pero después de agregar un valor a <code>octubre</code> y otro a <code>noviembre</code>, el programa imprime <code>2 2</code>. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                'class Serie:',
                '    observaciones = []',
                '',
                '    def agregar(self, valor):',
                '        self.observaciones.append(valor)',
            ]}
            lineaCorrecta={2}
            tipos={[
                'Error de sintaxis: una lista no puede ir suelta en el cuerpo de la clase.',
                'Error de tipo: append no acepta un float como nuevo elemento de la lista.',
                'Error de nombre: falta self en la línea 2, justo delante de observaciones.',
                'Error de lógica: la lista es de la clase y la comparten todas las series.',
            ]}
            tipoCorrecto={3}
            consecuencias={[
                'Cada serie ve los valores de todas las demás.',
                'El programa se detiene al crear la segunda serie.',
                'Los valores se pierden al salir de agregar.',
                'Python rechaza la clase al importarla.',
            ]}
            consecuenciaCorrecta={0}
            explicacion={<>La documentación lo advierte: con objetos mutables, como las listas, los datos compartidos pueden tener efectos sorprendentes; una lista que debe ser de cada instancia no puede ser atributo de clase, porque una sola lista queda compartida por todas las instancias <Cita k='python-doc-tutorial-classes' loc='§9.3.5' />. La lista va en <code>__init__</code>: <code>self.observaciones = []</code>. Lo comprobamos ejecutándolo: imprime <code>2 2</code>.</>}
            impacto={<>Las series de octubre y noviembre se mezclan sin ningún error visible. Cualquier rendimiento o volatilidad calculado sobre una de ellas incluye datos de la otra.</>}
        />
    </div>
);

/* ------------------------------------------------------------ 4. Rendimientos y volatilidad */

const EstadisticaSection = () => (
    <div className="prose-lp">
        <h3>Simple o logarítmico</h3>
        <p>Entre dos valores consecutivos {'\\(P_{t-1}\\)'} y {'\\(P_t\\)'}, el rendimiento simple es {'\\(R_t = P_t / P_{t-1} - 1\\)'} y el logarítmico es {'\\(r_t = \\ln(P_t / P_{t-1})\\)'}. Para cambios pequeños casi coinciden. El logarítmico tiene una propiedad que se deriva en una línea: la suma de los rendimientos de un periodo es el rendimiento de todo el periodo, porque la suma de logaritmos es el logaritmo del producto y el producto de los cocientes se cancela en cadena:</p>
        <Eq>{'$$\\sum_{t=1}^{n} r_t = \\sum_{t=1}^{n} \\ln\\frac{P_t}{P_{t-1}} = \\ln\\frac{P_n}{P_0}$$'}</Eq>
        <CodeBlock title="rendimientos.py" lang="python" code={CODIGO_RENDIMIENTOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RENDIMIENTOS} />) }]} />
        <p>La tercera línea comprueba la derivación con los datos: la suma de los 16 rendimientos logarítmicos de noviembre da lo mismo que el logaritmo del cociente entre el último valor y el primero.</p>

        <h3>Volatilidad móvil</h3>
        <p><code>volatilidad(5)</code> calcula, para cada ventana de cinco rendimientos consecutivos, su desviación estándar muestral: la raíz de la varianza muestral <Cita k='python-doc-statistics' loc='stdev()' />. Es la medida de dispersión que el capítulo 8 volverá configurable.</p>
        <Box type="warn" label="Un rendimiento entre filas no es un rendimiento diario">
            <p className="mb-0">Cada fila de la TRM es un intervalo de vigencia: la del 7 de noviembre rige hasta el 9. Un rendimiento entre dos filas consecutivas puede abarcar uno, dos o tres días. Para comparar periodos hay que decidir el paso de tiempo, y esa decisión es estadística, no de programación. Es el tema del capítulo 7; por eso el docstring de <code>rendimientos()</code> lo advierte.</p>
        </Box>

        <Ejercicio tipo="E7"><MCQ
            pregunta="La última volatilidad de noviembre (0,0241) es más del doble de las anteriores. ¿Qué la explica?"
            opciones={[
                { texto: 'Un error de redondeo al calcular la desviación estándar', correcta: false },
                { texto: 'Que la ventana de 5 es demasiado corta para medir', correcta: false },
                { texto: 'Que la última fila abarca tres días en vez de uno', correcta: false },
                { texto: 'Los saltos de la TRM entre el 24 y el 28', correcta: true, justificacion: 'La última ventana incluye la subida a 3592,03 y 3630,89 y la caída a 3498,46: rendimientos grandes en ambas direcciones. La desviación estándar mide esa dispersión. El intervalo de la última fila influye en cómo se lee el rendimiento, pero no explica por sí solo el salto.' },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 5. Herencia y polimorfismo */

const HerenciaSection = () => (
    <div className="prose-lp">
        <h3>Dos fuentes que se usan igual</h3>
        <p>En clase a veces no hay internet, y las pruebas no deben depender de la red (semana 2). Hacen falta dos fuentes de la TRM: la API real y la muestra guardada en un archivo. Las dos deben poder usarse en el mismo lugar. Para eso sirve la <strong>herencia</strong>: una clase base dice qué sabe hacer toda fuente, y cada hija lo hace a su manera. Este es <code>src/fuentes.py</code>:</p>
        <CodeBlock title="src/fuentes.py" lang="python" code={CODIGO_FUENTES} />
        <p><code>FuenteTRM</code> hereda de <code>ABC</code> y marca <code>pedir</code> con <code>@abstractmethod</code>. Así, una clase que no implementa todos sus métodos abstractos no se puede instanciar <Cita k='python-doc-abc' loc='@abstractmethod' />. La alternativa clásica es que el método de la base lance <code>NotImplementedError</code>, que es lo que la documentación pide a los métodos abstractos de una clase base definida por el usuario <Cita k='python-doc-exceptions' loc='NotImplementedError' />. Pero así el error aparece al llamar el método, no al crear el objeto.</p>
        <FiguraComposicionHerencia />
        <CodeBlock title="usar_fuentes.py" lang="python" code={CODIGO_USAR_FUENTES} />
        <Accordion items={[{ titulo: 'Ver salida (ejecutada el 2026-12-07)', contenido: (<CodeBlock lang="text" code={SALIDA_USAR_FUENTES} />) }]} />

        <h3>Polimorfismo: con herencia y sin ella</h3>
        <p><code>construir_serie</code> no pregunta de qué tipo es la fuente: solo llama a <code>.pedir()</code>. Por eso funciona con las dos hijas de <code>FuenteTRM</code> y también con <code>FuenteFija</code>, que no hereda de nada. Ese estilo se llama <em>duck typing</em>: no se mira el tipo del objeto para saber si tiene la interfaz correcta, simplemente se usa el método. Al poner el acento en las interfaces y no en los tipos, permite la sustitución polimórfica <Cita k='python-doc-glossary' loc='«duck-typing»' />. La herencia de <code>FuenteTRM</code> no es lo que hace posible el polimorfismo. Lo que aporta es el error temprano si a una fuente le falta <code>pedir</code>.</p>

        <h3>Cuando la hija tiene su propio <code>__init__</code></h3>
        <p>Si un atributo o método no está en la clase hija, la búsqueda sigue en la clase base <Cita k='python-doc-tutorial-classes' loc='§9.5' />. Con <code>__init__</code> hay que tener cuidado: si la hija escribe el suyo, el de la base solo corre si lo llamas con <code>super().__init__()</code>.</p>
        <TablaTraza
            titulo="Traza: ¿en qué orden se imprime?"
            enunciado={<>Completa la columna <strong>Salida</strong> para <code>FuenteConTimeout(10)</code>.</>}
            codigo={CODIGO_SUPER}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'instruccion', titulo: 'Qué se ejecuta' },
                { clave: 'salida', titulo: 'Salida' },
            ]}
            ocultas={['salida']}
            filas={[
                { paso: 1, instruccion: 'FuenteConTimeout(10) entra a su __init__', salida: '2. FuenteConTimeout.__init__ empieza' },
                { paso: 2, instruccion: 'super().__init__() ejecuta el de Fuente', salida: '1. Fuente.__init__' },
                { paso: 3, instruccion: 'vuelve a la hija y asigna timeout', salida: '3. FuenteConTimeout.__init__ termina' },
                { paso: 4, instruccion: 'print(f.peticiones, f.timeout)', salida: '0 10' },
            ]}
            pista="Los números del texto no son el orden: la hija empieza primero."
        />

        <h3>¿Herencia o parámetro?</h3>
        <p>Un ejemplo que circula para enseñar herencia es una clase <code>Poblacion</code> y otra <code>Muestra</code> cuya única diferencia es dividir la varianza por {'\\(N\\)'} o por {'\\(N-1\\)'}. Para un estadístico eso no es un tipo distinto de dato, sino una decisión sobre el estimador. Las librerías la resuelven sin herencia. La biblioteca estándar tiene dos funciones: <code>pvariance</code> para la población y <code>variance</code> para la muestra <Cita k='python-doc-statistics' loc='variance() y pvariance()' />. NumPy usa un solo argumento: el divisor es {'\\(N - \\text{ddof}\\)'} <Cita k='numpy-doc-var' loc='parámetro «ddof»' />.</p>
        <CodeBlock title="ddof.py" lang="python" code={CODIGO_DDOF} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DDOF} />) }]} />

        <Ejercicio tipo="E8"><MCQ
            pregunta="Tu serie necesita la varianza poblacional para un informe y la muestral para un intervalo de confianza. ¿Cómo lo diseñas?"
            opciones={[
                { texto: 'Un método varianza(muestral=True), como el ddof de NumPy', correcta: true, justificacion: 'Población frente a muestra cambia el estimador, no el tipo de dato: la misma serie puede necesitar los dos. Un parámetro lo expresa sin duplicar la serie. La herencia sirve cuando los objetos se comportan distinto pero se usan igual, como las dos fuentes.' },
                { texto: 'Dos subclases, SeriePoblacion y SerieMuestra, que redefinen varianza()', correcta: false },
                { texto: 'Una clase base abstracta con varianza() y dos hijas', correcta: false },
                { texto: 'Siempre la muestral: la poblacional no se usa nunca', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 6. El cimiento */

const CimientoSection = () => (
    <div className="prose-lp">
        <p>Hasta aquí la POO puede parecer una forma más ordenada de escribir lo mismo. Esta sección muestra por qué no lo es: Pydantic, FastAPI y SQLAlchemy, las tres librerías del resto del curso, piden que describas tus datos con clases y anotaciones de tipo. Hoy aprendiste a escribirlas.</p>
        <FiguraAnotacion />

        <h3>Pydantic (semana 4): la anotación se comprueba</h3>
        <p>En la sección 2, <code>@dataclass</code> aceptó <code>"tres mil"</code> como valor. Esta es la misma observación escrita como modelo de Pydantic:</p>
        <CodeBlock title="observacion_pydantic.py" lang="python" code={CODIGO_PYDANTIC} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_PYDANTIC} />) }]} />
        <p>Con el texto <code>"3182.99"</code> y las fechas en texto, Pydantic convirtió cada campo a su tipo. Con <code>"tres mil"</code>, <code>"ayer"</code> y <code>None</code>, se negó y explicó tres errores. Es lo que la semana 2 hacía a mano con <code>a_registro</code>. Un modelo de Pydantic se escribe como una dataclass, pero no es una: Pydantic ofrece aparte sus propias dataclasses con validación, y aclara que no reemplazan a sus modelos <Cita k='pydantic-doc-dataclasses' loc='introducción' />.</p>

        <h3>FastAPI (semana 6): la anotación es el contrato</h3>
        <p>Si una función de FastAPI recibe un modelo de Pydantic, FastAPI lee el cuerpo de la petición como JSON, convierte y valida los datos, y genera los esquemas que usa la documentación automática <Cita k='fastapi-doc-body' loc='«Results»' />. Si los datos no son válidos, lanza un error de validación que ya trae su propio manejador <Cita k='fastapi-doc-errors' loc='«Override request validation exceptions»' />. No lo programas: lo deduce de tus clases.</p>

        <h3>SQLAlchemy (semana 9): la clase es una tabla</h3>
        <p>En SQLAlchemy 2.0 escribes <code>class Base(DeclarativeBase): pass</code> y cada modelo hereda de <code>Base</code>. Es la misma sintaxis de herencia de la sección 5, con otro propósito: al heredar, la librería prepara la clase nueva como un mapeo declarativo <Cita k='sqlalchemy-doc-mapping-api' loc='«DeclarativeBase»' />; con su <code>__tablename__</code> y sus columnas, queda asociada a una tabla. No se trata de redefinir métodos, como en las fuentes, sino de que la librería se entere de que la clase existe.</p>
        <p>Ahí la anotación cambia un poco: el campo se escribe <code>valor: Mapped[float]</code>. Con <code>valor: float</code> a secas, SQLAlchemy 2.0 no monta la clase y lanza <code>MappedAnnotationError</code> (comprobado con la versión 2.0.59). Lo verás en el capítulo 9.</p>

        <Box type="tip" label="La idea que te llevas">
            <p className="mb-0">A partir de la semana 4 vas a escribir menos funciones y más clases que describen la forma de los datos. Muchas las instancia el framework cuando llega una petición; otras las vas a crear tú en las pruebas (semana 10) y al guardar en la base de datos (semana 9).</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 7. Práctica guiada */

const PracticaSection = () => (
    <div className="prose-lp">
        <p>Esta es la práctica de la sesión (180 min). Al terminar, el código de tu proyecto está en clases con responsabilidades separadas: la observación, la serie y la fuente. Es lo que el syllabus pide para esta semana.</p>
        <OrdenaPasos
            titulo="Ordena la construcción de la serie"
            enunciado="Desde la fuente hasta la volatilidad: ordena lo que pasa al llamar construir_serie(FuenteMuestra(ruta), desde, hasta).volatilidad(5)."
            lang="python"
            pasos={[
                'origen.pedir(desde, hasta) devuelve las filas en texto',
                'fuente.a_registro(f) convierte cada fila (semana 2)',
                'ObservacionTRM(**registro) crea cada observación',
                'SerieTRM([...]) las guarda ordenadas por fecha',
                'serie.volatilidad(5) calcula sobre los rendimientos logarítmicos',
            ]}
            pista="Nada se convierte antes de pedirse, y la serie no existe hasta que hay observaciones."
        />
        <Ejercicio tipo="E8"><Reto
            titulo="Tu proyecto en clases"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero.</li>
                    <li>Crear la clase base de tu fuente lanza <code>TypeError</code>.</li>
                    <li><code>len</code>, <code>for</code> y la selección por fechas funcionan sobre tu serie, y <code>print</code> muestra algo útil.</li>
                    <li>Ninguna lista es atributo de clase, y ninguna función de análisis imprime.</li>
                    <li><code>mypy src</code> no encuentra errores.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En el repositorio de tu proyecto, escribe <code>src/serie.py</code> con una <code>@dataclass(frozen=True)</code> para la observación de tu fuente de datos y una clase de serie que la contenga (composición), con <code>__len__</code>, <code>__iter__</code>, <code>__getitem__</code> y <code>__repr__</code>.</li>
                <li>Mueve a métodos de la serie las funciones de <code>limpieza.py</code> de la semana 1 que trabajan sobre la serie (los rendimientos, por ejemplo).</li>
                <li>En <code>src/fuentes.py</code>, una clase base abstracta con <code>pedir</code> y dos implementaciones: la de la semana 2 contra la API y una que lee la muestra congelada de <code>tests/datos/</code>.</li>
                <li>En <code>tests/</code>, pruebas sin red para la serie y para las fuentes, incluida una que compruebe que la base no se instancia.</li>
                <li>Haz commits con sentido y súbelos.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace al repositorio. Si te atascas, compara con la etiqueta <code>cap-03</code> de <code>trm-api</code>, pero escribe tu versión.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 8. Consulta: clases con Gemini */

const ConsultaIASection = () => (
    <div className="prose-lp">
        <p>Material de consulta, fuera de la sesión. Aquí usas un modelo de lenguaje para generar clases y las lees con lo que aprendiste hoy: ¿dónde está el <code>__init__</code>?, ¿qué atributos son de instancia?, ¿hay algún atributo de clase mutable?</p>
        <Box type="warn" label="Necesitas una clave de Gemini">
            <p className="mb-0">Créala en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta de Google. La página no la guarda: la escribes en cada sesión y viaja en una cabecera, no en la URL (semana 2). Cómo se guarda un secreto en un proyecto es el tema de la semana 8.</p>
        </Box>
        <AIClassBuilder />

        <h3>Lo mismo, desde Python</h3>
        <p>El SDK vigente es <code>google-genai</code>, y se importa con <code>from google import genai</code>. Muchos tutoriales todavía enseñan <code>google-generativeai</code>, cuyo soporte terminó definitivamente el 30 de noviembre de 2025 <Cita k='google-generativeai-deprecado' loc='«Support Plan for this Repository»' />. El guion usa la Interactions API, que desde junio de 2026 es de disponibilidad general y la interfaz recomendada para proyectos nuevos <Cita k='gemini-doc-interactions' loc='introducción' />.</p>
        <CodeBlock lang="shell" code={`pip install google-genai python-dotenv
export GEMINI_API_KEY="tu_clave"          # macOS y Linux
$env:GEMINI_API_KEY="tu_clave"            # Windows (PowerShell)`} />
        <CodeBlock title="Constructor_Clases_IA.py" lang="python" code={CODIGO_GEMINI} />
        <p>Lo que usa el guion y no se vio antes:</p>
        <ul>
            <li><strong><code>@staticmethod</code></strong> marca un método que no usa <code>self</code>: es una función que vive dentro de la clase porque solo le sirve a ella.</li>
            <li><strong><code>class ErrorDeGeneracion(RuntimeError)</code></strong> es una excepción propia, hecha por herencia. Así, quien llama puede distinguir un fallo de Gemini de cualquier otro.</li>
            <li><strong>El manejo de errores:</strong> el guion reintenta solo lo que puede salir distinto la segunda vez (429 y 5xx) y deja subir el resto. Es la regla del tutorial oficial: ser lo más específico posible con las excepciones que se manejan, y dejar que las inesperadas sigan su camino <Cita k='python-doc-tutorial-errors' loc='§8.3' />.</li>
        </ul>
        <Box type="info" label="Para practicar">
            <p className="mb-0">Genera una clase para «Estudiante», revisa si tiene algún atributo de clase mutable y escribe una clase hija <code>EstudianteUsta</code> que llame a <code>super().__init__()</code> y agregue <code>promedio_semestral()</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 9. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Observación', desc: '@dataclass(frozen=True): dato inmutable y comparable' },
            { num: 2, title: 'Serie', desc: 'Composición y métodos especiales' },
            { num: 3, title: 'Fuente', desc: 'Base abstracta e hijas intercambiables' },
            { num: 4, title: 'Cálculo', desc: 'Rendimientos y volatilidad como métodos' },
        ]} />

        <h3>Puente al capítulo 4</h3>
        <p>Tu <code>ObservacionTRM</code> aceptó <code>valor="tres mil"</code> sin protestar, y la validación sigue viviendo en <code>a_registro</code>, escrita a mano. En la semana 4 la observación pasa a ser un modelo de Pydantic: la misma clase y las mismas anotaciones, pero la conversión y los errores los hace la librería. <code>a_registro</code> desaparece.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: '¿Qué hace __init__ cuando escribes ObservacionTRM(...)?',
                opciones: [
                    { texto: 'Crea el objeto en memoria y lo devuelve.', correcta: false },
                    { texto: 'Inicializa el objeto que Python acaba de crear.', correcta: true },
                    { texto: 'Comprueba que cada argumento sea del tipo anotado.', correcta: false },
                    { texto: 'Registra la clase para que se pueda importar.', correcta: false },
                ],
                justificacion: 'El objeto lo crea __new__; __init__ se llama justo después, con los argumentos, para darle su estado inicial. Ninguno de los dos comprueba los tipos anotados.',
            },
            {
                pregunta: 'SerieTRM guarda una lista de ObservacionTRM como atributo. ¿Qué relación es?',
                opciones: [
                    { texto: 'Herencia: SerieTRM es una ObservacionTRM.', correcta: false },
                    { texto: 'Polimorfismo: las dos tienen el mismo método.', correcta: false },
                    { texto: 'Composición: la serie tiene observaciones.', correcta: true },
                    { texto: 'Ninguna: son dos clases independientes.', correcta: false },
                ],
                justificacion: 'Composición es «tiene un»: un objeto guarda otros como atributo. Herencia es «es un». Una serie no es una observación.',
            },
            {
                pregunta: '¿Qué ganas al marcar pedir con @abstractmethod en FuenteTRM?',
                opciones: [
                    { texto: 'Que pedir se ejecute más rápido en las hijas.', correcta: false },
                    { texto: 'Que nadie pueda crear una fuente sin pedir.', correcta: true },
                    { texto: 'Que las hijas no necesiten escribir pedir.', correcta: false },
                    { texto: 'Que construir_serie solo acepte hijas de FuenteTRM.', correcta: false },
                ],
                justificacion: 'Una clase con métodos abstractos sin implementar no se puede instanciar: el error aparece al crear el objeto, no al usarlo. Pero construir_serie sigue aceptando cualquier objeto con pedir (duck typing).',
            },
            {
                pregunta: 'Escribes len(serie) y Python responde TypeError. ¿Qué falta?',
                opciones: [
                    { texto: 'El método __len__ en la clase.', correcta: true },
                    { texto: 'Un atributo len en cada instancia.', correcta: false },
                    { texto: 'Importar len desde la librería collections.', correcta: false },
                    { texto: 'Que la clase herede de la clase list de Python.', correcta: false },
                ],
                justificacion: 'len() llama al método especial __len__. No hace falta heredar de list: basta con definir el método, que debe devolver un entero mayor o igual que cero.',
            },
            {
                pregunta: '@dataclass aceptó valor="tres mil" para un campo anotado como float. ¿Por qué?',
                opciones: [
                    { texto: 'Porque frozen=True desactiva las comprobaciones.', correcta: false },
                    { texto: 'Porque convirtió el texto a número sin avisar.', correcta: false },
                    { texto: 'Porque la anotación describe el tipo y no lo comprueba.', correcta: true },
                    { texto: 'Porque el campo valor no tenía un valor por defecto.', correcta: false },
                ],
                justificacion: 'Python no hace cumplir las anotaciones (semana 1), y @dataclass las usa para escribir __init__ y __repr__, no para validar. Quien sí las comprueba es Pydantic (semana 4).',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://docs.python.org/3.14/tutorial/classes.html" target="_blank" rel="noopener">El tutorial oficial de Python, capítulo 9 (Clases)</a>.</li>
            <li><a href="https://docs.python.org/3.14/library/dataclasses.html" target="_blank" rel="noopener">La documentación de <code>dataclasses</code></a>, con sus ejemplos.</li>
        </ul>

        <Referencias />
    </div>
);
