import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ConectarWhatsAppApi, CreateAgenteApi, ListModulosApi, UpdateAgenteApi } from "../api";
import { abrirRegistroWhatsApp } from "../whatsappConnect";
import type { Agente, Modulo } from "../types";

const MODELOS = [
  { value: "gemini-3.7-flash", label: "Gemini Flash · rápido y económico" },
  { value: "gemini-pro-latest", label: "Gemini Pro · más preciso, más costoso" },
];

interface Props {
  agente: Agente | null; // null = crear
  onClose: () => void;
  onSaved: () => void;
}

const AgenteFormModal: React.FC<Props> = ({ agente, onClose, onSaved }) => {
  const [nombre, setNombre] = useState(agente?.nombre ?? "");
  const [instrucciones, setInstrucciones] = useState(agente?.instrucciones ?? "");
  const [modelo, setModelo] = useState(agente?.modelo ?? MODELOS[0].value);
  const [isActive, setIsActive] = useState(agente?.is_active ?? true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modulos, setModulos] = useState<Modulo[]>([]);
  const [idModulo, setIdModulo] = useState<number | null>(agente?.id_modulo_ref ?? null);
  const [telefono, setTelefono] = useState(agente?.whatsapp_conectado ? agente.whatsapp_telefono : "");
  const [conectando, setConectando] = useState(false);
  const [errorWa, setErrorWa] = useState<string | null>(null);
  const [conectadoAhora, setConectadoAhora] = useState(false);

  useEffect(() => {
    ListModulosApi().then(setModulos).catch(() => setModulos([]));
  }, []);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);

    const data = {
      nombre: nombre.trim(),
      instrucciones: instrucciones.trim(),
      modelo,
      is_active: isActive,
      id_modulo_ref: idModulo,
    };

    try {
      if (agente) {
        await UpdateAgenteApi(agente.id, data);
      } else {
        await CreateAgenteApi(data);
      }
      onSaved();
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "No se pudo guardar el agente.");
    } finally {
      setGuardando(false);
    }
  };

  const conectarWhatsApp = async () => {
    if (!agente) return;
    setErrorWa(null);
    setConectando(true);
    try {
      const registro = await abrirRegistroWhatsApp();
      const res = await ConectarWhatsAppApi(agente.id, registro);
      setTelefono(res.telefono);
      setConectadoAhora(true);
    } catch (err: any) {
      setErrorWa(err?.response?.data?.error ?? err?.message ?? "No se pudo conectar WhatsApp.");
    } finally {
      setConectando(false);
    }
  };

  // al cerrar después de conectar, se recarga la lista de agentes
  const cerrar = () => (conectadoAhora ? onSaved() : onClose());

  // Portal al body: el contenedor del layout (relative z-10) dejaría el
  // modal por debajo del header y del menú lateral.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <form
        onSubmit={guardar}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-gray-900 shadow-2xl border border-gray-200 dark:border-white/10"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/10">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {agente ? `Configurar a ${agente.nombre}` : "Nuevo agente"}
          </h2>
          <button type="button" onClick={cerrar} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-5 overflow-y-auto">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Nombre</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">Así se presenta con tus clientes</span>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: María"
              maxLength={100}
              required
              className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none transition focus:border-gray-400 dark:focus:border-white/30"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Instrucciones</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">Cómo debe hablar, qué puede decir y qué no</span>
            <textarea
              value={instrucciones}
              onChange={(e) => setInstrucciones(e.target.value)}
              placeholder="Ej: Eres María, atiendes a los clientes de la pizzería con amabilidad y respuestas cortas..."
              rows={7}
              minLength={10}
              required
              className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none transition focus:border-gray-400 dark:focus:border-white/30 resize-y"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Encargado de</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              Opcional. Eco le preguntará a este agente todo lo de ese módulo
            </span>
            <select
              value={idModulo ?? ""}
              onChange={(e) => setIdModulo(e.target.value ? Number(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 outline-none transition focus:border-gray-400 dark:focus:border-white/30"
            >
              <option value="" className="bg-white dark:bg-gray-900">Ninguno (por ejemplo, para atender WhatsApp)</option>
              {modulos.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-gray-900">{m.nombre}</option>
              ))}
            </select>
          </label>

          {idModulo === null && (
            <div className="rounded-xl border border-gray-200 dark:border-white/10 p-4 space-y-3">
              <div>
                <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">WhatsApp</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">
                  {agente
                    ? "El número con el que este agente atiende a tus clientes. Meta te pedirá iniciar sesión con Facebook para confirmar que eres el dueño del número."
                    : "Guarda el agente primero para poder conectar su WhatsApp."}
                </span>
              </div>
              {telefono && <p className="text-sm text-green-600">Conectado: {telefono}</p>}
              {agente && (
                <button
                  type="button"
                  onClick={conectarWhatsApp}
                  disabled={conectando}
                  className="rounded-full bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-60"
                >
                  {conectando ? "Conectando..." : telefono ? "Cambiar número" : "Conectar WhatsApp"}
                </button>
              )}
              {errorWa && <p className="text-sm text-red-600">{errorWa}</p>}
            </div>
          )}

          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Modelo</span>
            <select
              value={modelo}
              onChange={(e) => setModelo(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none transition focus:border-gray-400 dark:focus:border-white/30"
            >
              {MODELOS.map((m) => (
                <option key={m.value} value={m.value} className="bg-white dark:bg-gray-900">{m.label}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center justify-between">
            <span>
              <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">Encendido</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">Apágalo para pausarlo sin borrarlo</span>
            </span>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`relative w-11 h-6 rounded-full transition-colors ${isActive ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${isActive ? "left-5" : "left-0.5"}`} />
            </button>
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-gray-100 dark:border-white/10">
          <button
            type="button"
            onClick={cerrar}
            className="rounded-full px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-5 py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-60"
          >
            {guardando ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

export default AgenteFormModal;
