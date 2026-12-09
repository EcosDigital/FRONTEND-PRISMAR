import React, { useLayoutEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowUpIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../../shared/context/AuthContext';
import { AskCopilotApi, type EnlaceSugerido } from '../../../shared/components/layout/copilot.api';
import ecoImg from '../../../assets/eco.png';

interface Turno {
  pregunta: string;
  respuesta?: string;
  enlace?: EnlaceSugerido;
  error?: string;
}

// formato de la respuesta en markdown (no hay plugin de tipografía)
const markdownClass =
  'leading-relaxed [&_p]:m-0 [&_p+p]:mt-3 ' +
  '[&_ul]:mt-2 [&_ul]:pl-5 [&_ul]:list-disc [&_ol]:mt-2 [&_ol]:pl-5 [&_ol]:list-decimal ' +
  '[&_li]:mt-1 [&_strong]:font-semibold [&_h1]:text-base [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold ' +
  '[&_h3]:font-semibold [&_h1]:mt-3 [&_h2]:mt-3 [&_h3]:mt-3 ' +
  '[&_code]:rounded [&_code]:bg-slate-100 dark:[&_code]:bg-gray-800 [&_code]:px-1';

/* ─────────────────────────────────────────────
   HOME = CHAT CON ECO (estilo ChatGPT)
───────────────────────────────────────────── */
const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const userName = user?.nombre?.split(' ')[0] || '';

  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ultimoRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const preguntar = async (pregunta: string) => {
    const limpia = pregunta.trim();
    if (!limpia || enviando) return;

    setTurnos((prev) => [...prev, { pregunta: limpia }]);
    setTexto('');
    if (areaRef.current) areaRef.current.style.height = 'auto';
    setEnviando(true);

    try {
      const { respuesta, enlace } = await AskCopilotApi(limpia);
      setTurnos((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, respuesta, enlace } : t)));
    } catch (err: any) {
      const motivo = err?.response?.data?.error ?? 'No pude responder ahora. Intenta de nuevo.';
      setTurnos((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, error: motivo } : t)));
    } finally {
      setEnviando(false);
    }
  };

  // la pregunta nueva queda arriba; la respuesta se lee hacia abajo
  useLayoutEffect(() => {
    ultimoRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [turnos.length]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      preguntar(texto);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTexto(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
  };

  const vacio = turnos.length === 0;

  const cajaEscribir = (
    <div
      className="flex items-end gap-2 rounded-3xl border border-slate-300 dark:border-gray-700
                 bg-white dark:bg-gray-800 shadow-lg shadow-slate-900/5 dark:shadow-none
                 pl-5 pr-3 py-3 focus-within:border-slate-400 dark:focus-within:border-gray-500 transition"
    >
      <textarea
        ref={areaRef}
        value={texto}
        onChange={onChange}
        onKeyDown={onKeyDown}
        rows={1}
        maxLength={2000}
        placeholder="Pregúntale a Eco cómo hacer cualquier cosa en Prismar"
        className="flex-1 resize-none bg-transparent text-base outline-none py-1.5 max-h-[200px]
                   text-slate-900 dark:text-gray-100 placeholder:text-slate-400"
      />
      <button
        type="button"
        onClick={() => preguntar(texto)}
        disabled={!texto.trim() || enviando}
        title="Enviar"
        className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full
                   bg-slate-900 text-white dark:bg-white dark:text-gray-900
                   disabled:opacity-30 transition"
      >
        <ArrowUpIcon className="w-4 h-4" strokeWidth={2.5} />
      </button>
    </div>
  );

  /* ── Pantalla de bienvenida: saludo + caja centrada ── */
  if (vacio) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] px-4 sm:px-8">
        <div className="w-full max-w-3xl">
          <div className="flex flex-col items-center text-center gap-3 mb-8">
            <img src={ecoImg} alt="Eco" className="w-16 h-16 rounded-full object-cover shadow-md" />
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
              Hola{userName ? `, ${userName}` : ''}. ¿En qué puedo ayudarte?
            </h1>
          </div>
          {cajaEscribir}
        </div>
      </div>
    );
  }

  /* ── Conversación: mensajes con scroll + caja abajo ── */
  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="max-w-3xl mx-auto">
          {turnos.map((t, i) => {
            const esUltimo = i === turnos.length - 1;
            return (
              <div
                key={i}
                ref={esUltimo ? ultimoRef : undefined}
                className={`scroll-mt-4 space-y-5 pb-8 ${esUltimo ? 'min-h-[calc(100vh-14rem)]' : ''}`}
              >
                {/* pregunta */}
                <div className="flex justify-end">
                  <div className="max-w-[80%] rounded-3xl bg-slate-100 dark:bg-gray-800 text-slate-900 dark:text-gray-100 px-5 py-2.5 text-[15px] whitespace-pre-wrap">
                    {t.pregunta}
                  </div>
                </div>

                {/* respuesta */}
                <div className="flex gap-3">
                  <img src={ecoImg} alt="Eco" className="w-8 h-8 shrink-0 rounded-full object-cover" />
                  <div className="min-w-0 flex-1 text-[15px] text-slate-800 dark:text-gray-100 pt-1">
                    {!t.respuesta && !t.error && (
                      <div className="flex gap-1 pt-2">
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
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-gray-700 px-4 py-1.5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-gray-800"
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

      <div className="px-4 sm:px-8 pb-5 pt-2 bg-white dark:bg-gray-900">
        <div className="max-w-3xl mx-auto">{cajaEscribir}</div>
      </div>
    </div>
  );
};

export default Dashboard;
