import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, Settings2, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { EnviarMensajeApi } from "../api";
import type { Agente } from "../types";

// formato de las respuestas en markdown (no hay plugin de tipografía)
const markdownClass =
  "[&_p]:m-0 [&_p+p]:mt-2 [&_ul]:mt-1.5 [&_ul]:pl-5 [&_ul]:list-disc " +
  "[&_ol]:mt-1.5 [&_ol]:pl-5 [&_ol]:list-decimal [&_li]:mt-0.5 [&_strong]:font-semibold";

interface Props {
  agente: Agente | null;
  onConfigurar: () => void;
}

const ChatPanel: React.FC<Props> = ({ agente, onConfigurar }) => {
  const [mensajes, setMensajes] = useState<{ esIA: boolean; texto: string }[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);
  const cajaRef = useRef<HTMLTextAreaElement>(null);

  // al vaciar la caja (después de enviar) vuelve a una sola línea
  useEffect(() => {
    if (texto === "" && cajaRef.current) cajaRef.current.style.height = "auto";
  }, [texto]);

  // sesión de la conversación: cada vez que se abre la pantalla o se cambia
  // de agente empieza una nueva (el agente no recuerda chats anteriores)
  const sesionRef = useRef<string>(crypto.randomUUID());

  // al cambiar de agente se limpia la conversación y empieza otra sesión
  useEffect(() => {
    setMensajes([]);
    setTexto("");
    sesionRef.current = crypto.randomUUID();
  }, [agente?.id]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, enviando]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const limpio = texto.trim();
    if (!agente || !limpio || enviando) return;

    setMensajes((prev) => [...prev, { esIA: false, texto: limpio }]);
    setTexto("");
    setEnviando(true);

    try {
      const { respuesta } = await EnviarMensajeApi(agente.id, limpio, sesionRef.current);
      setMensajes((prev) => [...prev, { esIA: true, texto: respuesta }]);
    } catch (err: any) {
      const motivo = err?.response?.data?.error ?? "No se pudo obtener respuesta.";
      setMensajes((prev) => [...prev, { esIA: true, texto: `⚠️ ${motivo}` }]);
    } finally {
      setEnviando(false);
    }
  };

  if (!agente) {
    return (
      <section className="flex-1 flex flex-col items-center justify-center gap-3 bg-slate-100 dark:bg-gray-900 text-gray-500 dark:text-gray-400">
        <span className="w-14 h-14 flex items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Bot className="w-7 h-7" />
        </span>
        <p className="text-sm">Selecciona o crea un agente para empezar</p>
      </section>
    );
  }

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-slate-100 dark:bg-gray-900">
      {/* Barra superior: pastilla con el nombre, abre la configuración */}
      <div className="flex justify-center py-3 bg-white dark:bg-gray-900 border-b border-slate-300 dark:border-gray-700">
        <button
          onClick={onConfigurar}
          title="Configurar agente"
          className="group flex items-center gap-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm pl-1.5 pr-4 py-1.5 hover:border-indigo-300 hover:shadow dark:hover:bg-gray-700"
        >
          <span className="w-7 h-7 flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white text-xs font-semibold">
            {agente.nombre.charAt(0).toUpperCase()}
          </span>
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{agente.nombre}</span>
          <Settings2 className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 dark:group-hover:text-gray-200" />
        </button>
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-10 py-6">
        {mensajes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <span className="w-16 h-16 flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white text-2xl font-semibold shadow-lg shadow-indigo-500/25">
              {agente.nombre.charAt(0).toUpperCase()}
            </span>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Hola, soy {agente.nombre}</h2>
            <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">
              Aquí podrás conversar conmigo para probar cómo respondo a tus clientes.
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 px-2.5 py-1 text-xs font-medium">
                <Sparkles className="w-3 h-3" />
                {agente.modelo}
              </span>
              {agente.is_active ? (
                <span className="rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300 px-2.5 py-1 text-xs font-medium">
                  Encendido
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 px-2.5 py-1 text-xs font-medium">
                  Apagado
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-3">
            {mensajes.map((m, i) => (
              <div key={i} className={`flex ${m.esIA ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    m.esIA
                      ? "bg-white text-gray-800 border border-slate-200 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                      : "bg-gray-900 text-white dark:bg-indigo-600"
                  }`}
                >
                  {m.esIA ? (
                    <div className={markdownClass}>
                      <ReactMarkdown>{m.texto}</ReactMarkdown>
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">{m.texto}</span>
                  )}
                </div>
              </div>
            ))}
            {enviando && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-white border border-slate-200 dark:bg-gray-800 dark:border-gray-700 px-4 py-3 flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}
            <div ref={finRef} />
          </div>
        )}
      </div>

      {/* Barra inferior: caja de escribir */}
      <form
        onSubmit={enviar}
        className="px-4 sm:px-10 py-4 bg-white dark:bg-gray-900 border-t border-slate-300 dark:border-gray-700"
      >
        <div className="flex items-end gap-2 rounded-3xl border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 focus-within:border-indigo-400">
          {/* Enter envía; Shift+Enter hace salto de línea. Crece hasta ~6 líneas. */}
          <textarea
            ref={cajaRef}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            disabled={!agente.is_active}
            maxLength={2000}
            placeholder={agente.is_active ? `Escríbele a ${agente.nombre} · Shift+Enter para nueva línea` : "El agente está apagado"}
            className="flex-1 resize-none bg-transparent text-sm leading-6 py-1 outline-none text-gray-900 dark:text-gray-100 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!texto.trim() || enviando || !agente.is_active}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </section>
  );
};

export default ChatPanel;
