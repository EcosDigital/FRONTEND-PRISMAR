import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { PaperAirplaneIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { AskCopilotApi, type EnlaceSugerido } from "../../../../shared/components/layout/copilot.api";

interface Turno {
  pregunta: string;
  respuesta?: string;
  enlace?: EnlaceSugerido;
  error?: string;
}

// formato de la respuesta en markdown (no hay plugin de tipografía)
const markdownClass =
  "leading-relaxed [&_p]:m-0 [&_p+p]:mt-3 " +
  "[&_ul]:mt-2 [&_ul]:pl-5 [&_ul]:list-disc [&_ol]:mt-2 [&_ol]:pl-5 [&_ol]:list-decimal " +
  "[&_li]:mt-1 [&_strong]:font-semibold [&_h1]:text-base [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold " +
  "[&_h3]:font-semibold [&_h1]:mt-3 [&_h2]:mt-3 [&_h3]:mt-3 " +
  "[&_code]:rounded [&_code]:bg-slate-100 dark:[&_code]:bg-gray-800 [&_code]:px-1";

const EcoPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const ultimoRef = useRef<HTMLDivElement>(null);
  const yaInicio = useRef(false);

  const preguntar = async (pregunta: string) => {
    const limpia = pregunta.trim();
    if (!limpia || enviando) return;

    setTurnos((prev) => [...prev, { pregunta: limpia }]);
    setTexto("");
    setEnviando(true);

    try {
      const { respuesta, enlace } = await AskCopilotApi(limpia);
      setTurnos((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, respuesta, enlace } : t)));
    } catch (err: any) {
      const motivo = err?.response?.data?.error ?? "No pude responder ahora. Intenta de nuevo.";
      setTurnos((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, error: motivo } : t)));
    } finally {
      setEnviando(false);
    }
  };

  // pregunta que llega desde el dashboard
  useEffect(() => {
    const inicial = (location.state as { pregunta?: string } | null)?.pregunta;
    if (inicial && !yaInicio.current) {
      yaInicio.current = true;
      navigate(location.pathname, { replace: true, state: null });
      preguntar(inicial);
    }
  }, []);

  // la pregunta nueva queda arriba; la respuesta se lee hacia abajo
  useLayoutEffect(() => {
    ultimoRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [turnos.length]);

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 flex flex-col h-[calc(100vh-8rem)] rounded-xl overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="max-w-3xl mx-auto">
          {turnos.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center gap-2 pt-24 text-slate-500 dark:text-gray-400">
              <span className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xl font-bold flex items-center justify-center">E</span>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Hola, soy Eco</h1>
              <p className="text-sm">Pregúntame cómo hacer cualquier cosa en Prismar.</p>
            </div>
          )}

          {turnos.map((t, i) => {
            const esUltimo = i === turnos.length - 1;
            return (
              <div
                key={i}
                ref={esUltimo ? ultimoRef : undefined}
                className={`scroll-mt-4 space-y-4 pb-8 ${esUltimo ? "min-h-[calc(100vh-16rem)]" : ""}`}
              >
                {/* pregunta */}
                <div className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-slate-900 dark:bg-blue-600 text-white px-4 py-2.5 text-sm whitespace-pre-wrap">
                    {t.pregunta}
                  </div>
                </div>

                {/* respuesta en bloque */}
                <div className="flex gap-3">
                  <span className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">E</span>
                  <div className="min-w-0 flex-1 text-sm text-slate-800 dark:text-gray-100">
                    {!t.respuesta && !t.error && (
                      <div className="flex gap-1 pt-3">
                        <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                        <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:150ms]" />
                        <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:300ms]" />
                      </div>
                    )}
                    {t.respuesta && (
                      <div className={markdownClass}>
                        <ReactMarkdown>{t.respuesta}</ReactMarkdown>
                      </div>
                    )}
                    {t.enlace && (
                      <a
                        href={t.enlace.path}
                        target="_blank"
                        // "opener": la pestaña nueva recibe copia de la sesión (sessionStorage)
                        rel="opener"
                        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-gray-700 px-3 py-1.5 text-sm font-medium hover:border-blue-500"
                      >
                        {t.enlace.label}
                        <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                      </a>
                    )}
                    {t.error && <p className="text-amber-600">⚠️ {t.error}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* caja de escribir */}
      <form
        onSubmit={(e) => { e.preventDefault(); preguntar(texto); }}
        className="border-t border-slate-200 dark:border-gray-800 px-4 sm:px-8 py-4 bg-white dark:bg-gray-900"
      >
        <div className="max-w-3xl mx-auto flex items-center gap-2 rounded-2xl border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 focus-within:border-blue-500">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={2000}
            placeholder="Escríbele a Eco"
            className="flex-1 bg-transparent text-sm outline-none text-slate-900 dark:text-gray-100 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!texto.trim() || enviando}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-blue-600 text-white disabled:opacity-40"
          >
            <PaperAirplaneIcon className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default EcoPage;
