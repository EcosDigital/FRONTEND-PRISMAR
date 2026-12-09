import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SparklesIcon, XMarkIcon, PaperAirplaneIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';
import { AskCopilotApi, EnlaceSugerido } from './copilot.api';

interface ChatMessage {
  role: 'user' | 'assistant' | 'error';
  content: string;
  enlace?: EnlaceSugerido;
}

// Reset compacto de los estilos por defecto de Markdown para que quepan
// bien dentro de una burbuja de chat angosta. Importante: Tailwind quita
// los números/viñetas por defecto (preflight), así que hay que
// reactivarlos explícitamente con list-decimal / list-disc, si no los
// pasos numerados se ven como texto corrido sin "1. 2. 3.".
const markdownBubbleClass =
  '[&_p]:m-0 [&_p+p]:mt-2 ' +
  '[&_ul]:mt-1.5 [&_ul]:mb-0 [&_ul]:pl-5 [&_ul]:list-disc [&_ul]:list-outside ' +
  '[&_ol]:mt-1.5 [&_ol]:mb-0 [&_ol]:pl-5 [&_ol]:list-decimal [&_ol]:list-outside ' +
  '[&_li]:mb-1.5 [&_li]:pl-1 [&_li]:leading-relaxed ' +
  '[&_strong]:font-semibold [&_a]:underline [&_a]:font-medium';

const CopilotWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const navigate = useNavigate();

  const handleSend = async () => {
    const pregunta = input.trim();
    if (!pregunta || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: pregunta }]);
    setInput('');
    setLoading(true);

    try {
      const { respuesta, enlace } = await AskCopilotApi(pregunta);
      setMessages((prev) => [...prev, { role: 'assistant', content: respuesta, enlace }]);
    } catch (error: any) {
      const detalle =
        error.response?.data?.error || 'No pude conectarme al asistente. Intenta de nuevo.';
      setMessages((prev) => [...prev, { role: 'error', content: detalle }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const goToLink = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-24 right-6 z-40 w-[320px] rounded-2xl border border-gray-200 dark:border-gray-700
                       bg-white dark:bg-gray-800 shadow-2xl shadow-blue-900/10 dark:shadow-black/40 p-4"
          >
            <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-gray-100 dark:border-gray-700">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
                <SparklesIcon className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-semibold text-gray-900 dark:text-white">Agente Prismar</p>
                <p className="text-[10.5px] text-gray-400 dark:text-gray-500">Pregúntame sobre el sistema</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto overflow-x-hidden no-scrollbar mb-3 space-y-2.5 pr-0.5">
              {messages.length === 0 && (
                <p className="text-[11.5px] text-gray-400 dark:text-gray-500 leading-relaxed">
                  Pregúntame cómo hacer algo en el sistema, por ejemplo: "¿dónde registro un cliente nuevo?"
                </p>
              )}

              {messages.map((msg, i) =>
                msg.role === 'user' ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[80%] break-words bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 text-[12px] leading-relaxed px-3 py-2 rounded-xl rounded-br-[3px]">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex justify-start">
                    <div
                      className={
                        msg.role === 'error'
                          ? 'max-w-[85%] break-words bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 text-red-800 dark:text-red-200 text-[12px] leading-relaxed px-3 py-2 rounded-xl rounded-bl-[3px]'
                          : 'max-w-[85%] break-words bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 text-violet-900 dark:text-violet-100 text-[12px] leading-relaxed px-3 py-2 rounded-xl rounded-bl-[3px]'
                      }
                    >
                      <div className={markdownBubbleClass}>
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>

                      {msg.enlace && (
                        <button
                          onClick={() => goToLink(msg.enlace!.path)}
                          className="mt-2 flex items-center gap-1 text-[11.5px] font-semibold text-violet-700 dark:text-violet-300 hover:text-violet-900 dark:hover:text-violet-100 transition-colors"
                        >
                          {msg.enlace.label}
                          <ArrowRightIcon className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ),
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 text-violet-900 dark:text-violet-100 text-[12px] leading-relaxed px-3 py-2 rounded-xl rounded-bl-[3px]">
                    Pensando…
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                placeholder="Pregúntale al Agente Prismar…"
                className="flex-1 bg-transparent text-[11.5px] text-gray-700 dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none disabled:opacity-60"
              />
              <button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                aria-label="Enviar pregunta"
                className="w-6 h-6 rounded-md bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0 disabled:opacity-50"
              >
                <PaperAirplaneIcon className="w-3 h-3 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-brand-blue to-brand-violet
                   flex items-center justify-center shadow-xl shadow-brand-blue/40"
        aria-label="Abrir Agente Prismar"
      >
        {open ? (
          <XMarkIcon className="w-6 h-6 text-white" />
        ) : (
          <>
            <SparklesIcon className="w-6 h-6 text-white" />
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-gray-900" />
          </>
        )}
      </motion.button>
    </>
  );
};

export default CopilotWidget;
